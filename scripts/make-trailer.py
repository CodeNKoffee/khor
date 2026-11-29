#!/usr/bin/env python3
"""Records Khor's trailer from the intro, one exact frame at a time, so it's smooth on any machine.

    python3 scripts/make-trailer.py

then open the address it prints in a browser and leave the tab in front until it says done. It writes:
  web/trailer.mp4                  1080p H.264 with the scene's own sounds mixed in
  docs/readme/trailer-poster.jpg   a still for the README

If encoding fails, the frames are kept: fix ffmpeg and run  python3 scripts/make-trailer.py --encode <frames folder>
Needs ffmpeg (with libx264, or Apple's VideoToolbox) and numpy. Serves only on 127.0.0.1.
"""
import http.server, json, os, shutil, subprocess, sys, tempfile, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
PORT = int(os.environ.get('PORT', 8770))
FRAMES = tempfile.mkdtemp(prefix='khor-trailer-')
RATE = 44100

def read_wav(path):
    with wave.open(path) as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2: data = data.reshape(-1, 2).mean(axis=1)
        src = w.getframerate()
    if src != RATE:  # simple linear resample is plenty for these clips
        data = np.interp(np.arange(0, len(data), src / RATE), np.arange(len(data)), data)
    return data

def soundtrack(sounds, seconds, out):
    """Mix each clip in at the moment the intro played it, with a gentle fade at the end."""
    mix = np.zeros(int(seconds * RATE) + RATE)
    for t, key in sounds:
        path = os.path.join(WEB, 'sounds', f'{key}.wav')
        if not os.path.exists(path): continue
        clip = read_wav(path) * 0.75
        i = int(t * RATE)
        mix[i:i + len(clip)] += clip[:len(mix) - i]
    mix = mix[:int(seconds * RATE)]
    fade = int(1.5 * RATE)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix /= max(1.0, np.abs(mix).max() / 0.9)
    with wave.open(out, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())

def ffmpeg():
    """An ffmpeg with libx264 if there is one (Homebrew's has it), else VideoToolbox, Apple's hardware encoder."""
    found = [e for e in dict.fromkeys(filter(None, [shutil.which('ffmpeg'), '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'])) if os.path.exists(e)]
    for exe in found:
        if 'libx264' in subprocess.run([exe, '-hide_banner', '-encoders'], capture_output=True, text=True).stdout:
            return exe, ['-c:v', 'libx264', '-preset', 'slow', '-crf', '28']
    if not found: sys.exit('ffmpeg is needed: brew install ffmpeg')
    return found[0], ['-c:v', 'h264_videotoolbox', '-b:v', '3M']

def finish(info):
    with open(os.path.join(FRAMES, 'info.json'), 'w') as f: json.dump(info, f)  # so --encode can retry
    fps, frames = info['fps'], info['frames']
    seconds = frames / fps
    audio = os.path.join(FRAMES, 'audio.wav')
    soundtrack(info.get('sounds', []), seconds, audio)
    out = os.path.join(WEB, 'trailer.mp4')
    exe, codec = ffmpeg()
    subprocess.run([exe, '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', os.path.join(FRAMES, '%05d.jpg'), '-i', audio,
                    '-vf', 'fade=t=out:st=%.2f:d=1.2' % (seconds - 1.2), *codec,
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', '-shortest', out], check=True)
    poster = os.path.join(FRAMES, '%05d.jpg' % min(frames - 1, int(37.5 * fps)))
    subprocess.run([exe, '-y', '-loglevel', 'error', '-i', poster, '-vf', 'scale=1280:-2', '-q:v', '3',
                    os.path.join(ROOT, 'docs', 'readme', 'trailer-poster.jpg')], check=True)
    print(f'Wrote web/trailer.mp4 ({os.path.getsize(out) / 1e6:.1f} MB, {seconds:.1f} s) and docs/readme/trailer-poster.jpg', flush=True)
    shutil.rmtree(FRAMES, ignore_errors=True)

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=WEB, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a): pass
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if self.path.startswith('/frame/'):
            n = int(self.path.rsplit('/', 1)[1])
            with open(os.path.join(FRAMES, '%05d.jpg' % n), 'wb') as f: f.write(body)
        elif self.path == '/done':
            finish(json.loads(body))
            self.send_response(200); self.end_headers()
            threading.Thread(target=server.shutdown).start()
            return
        self.send_response(204); self.end_headers()

if __name__ == '__main__':
    import threading
    if not shutil.which('ffmpeg') and not os.path.exists('/opt/homebrew/bin/ffmpeg'): sys.exit('ffmpeg is needed: brew install ffmpeg')
    if len(sys.argv) == 3 and sys.argv[1] == '--encode':
        FRAMES = sys.argv[2]
        with open(os.path.join(FRAMES, 'info.json')) as f: finish(json.load(f))
        sys.exit()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Open http://127.0.0.1:{PORT}/intro.html?trailer=1&record=1&size=1920x1080 and keep the tab in front.', flush=True)
    server.serve_forever()
