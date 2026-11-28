import Foundation
import Network

/// Tiny HTTP listener on 127.0.0.1 so tools (Claude Code hooks, git hooks, scripts) can poke the wallpaper:
///   curl -s http://127.0.0.1:47823/event/done
/// Requests that carry an Origin header (i.e. from a web page) are refused.
final class EventServer {
    static let port: UInt16 = 47823
    var onEvent: ((String) -> Void)?
    private var listener: NWListener?

    func start() {
        let params = NWParameters.tcp
        params.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: NWEndpoint.Port(rawValue: Self.port)!)
        params.allowLocalEndpointReuse = true
        do {
            listener = try NWListener(using: params)
        } catch {
            NSLog("Khor: event server failed: \(error)")
            return
        }
        listener?.newConnectionHandler = { [weak self] connection in self?.handle(connection) }
        listener?.stateUpdateHandler = { state in
            if case .failed(let error) = state { NSLog("Khor: event server stopped: \(error)") }
        }
        listener?.start(queue: .global(qos: .utility))
    }

    private func handle(_ connection: NWConnection) {
        connection.start(queue: .global(qos: .utility))
        connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { [weak self] data, _, _, _ in
            var status = "404 Not Found"
            if let data, let text = String(data: data, encoding: .utf8) {
                let lines = text.components(separatedBy: "\r\n")
                let parts = lines.first?.split(separator: " ") ?? []
                if lines.contains(where: { $0.lowercased().hasPrefix("origin:") }) {
                    status = "403 Forbidden"
                } else if parts.count >= 2, parts[1].hasPrefix("/event/") {
                    let name = String(parts[1].dropFirst(7).prefix { $0 != "?" })
                        .filter { $0.isLetter || $0 == "-" }.lowercased()
                    if name.isEmpty {
                        status = "400 Bad Request"
                    } else {
                        status = "204 No Content"
                        DispatchQueue.main.async { self?.onEvent?(name) }
                    }
                }
            }
            let reply = "HTTP/1.1 \(status)\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
            connection.send(content: reply.data(using: .utf8), completion: .contentProcessed { _ in connection.cancel() })
        }
    }
}
