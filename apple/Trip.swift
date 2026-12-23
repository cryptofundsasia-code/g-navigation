import CGNav

public final class Trip {
    public enum Event: Int32 { case start = 1, update, pause, resume, arrive, stop }
    public enum Turn: Int32 { case straight = 0, left, right, keepLeft, keepRight, uturn, roundabout, merge, exit }
    public struct Failure: Error { public let code: Int32 }
    private let handle: OpaquePointer

    public init?(id: Int32) {
        guard let ptr = gn_create(id) else { return nil }
        handle = ptr
    }

    deinit { gn_destroy(handle) }

    // Serialize access on one queue or actor.
    public func send(_ seq: Int32, _ event: Event, step: Int32 = 0, turn: Turn = .straight,
                     meters: Int32 = 0, remaining: Int32 = 0, eta: Int32 = 0,
                     speed: Int32 = 0, limit: Int32 = 0) throws -> String {
        let rc = gn_apply(handle, seq, event.rawValue, step, turn.rawValue,
                          meters, remaining, eta, speed, limit)
        guard rc == 0, let frame = gn_frame(handle) else { throw Failure(code: rc) }
        return String(cString: frame)
    }
}
