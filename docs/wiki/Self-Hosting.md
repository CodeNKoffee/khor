# Self Hosting

## Build the Mac app

```sh
xcode-select --install      # once
./scripts/build-app.sh      # builds build/Khor.app and sets up ~/.khor
```

Requires macOS 14 or later.

## Run the browser scene locally

```sh
python3 -m http.server -d web 8765
```

Open `http://localhost:8765/?debug`.

## Deploy the demo to Vercel

1. Import the repository in Vercel. No environment variables are needed.
2. `vercel.json` serves the `web` folder, with strict security headers.
3. Add your domain and point a CNAME to `cname.vercel-dns.com`.

## Update

Pull the latest code and run `./scripts/build-app.sh` again. Your `~/.khor` folder is kept.
