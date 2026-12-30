import AppKit
import Foundation

struct Request: Decodable {
    let iteration: String
    let key: String
    let code: String
    let shift: Bool
    let mirror: Bool?
    let kind: String
}

struct KeyReceipt: Encodable {
    let iteration: String
    let index: Int
    let key: String
    let code: String
    let shift: Bool
    let mirror: Bool
    let kind: String
    let time: Double
    let trusted = false
}

struct EditReceipt: Encodable {
    let iteration: String
    let index: Int
    let type: String
    let data: String?
    let value: String
    let time: Double
    let trusted = false
}

struct StopReceipt: Encodable {
    let type: String
    let time: Double
    let count: Int
    let keys: Int
    let iteration: String
}

struct Reply: Encodable {
    var key: KeyReceipt?
    var edit: EditReceipt?
    var error: String?
    var clock: Double?
    var focused: Bool?
    var stop: StopReceipt?
}

func now() -> Double {
    ProcessInfo.processInfo.systemUptime * 1000
}

let physicalCodes: [String: UInt16] = [
    "KeyA":0, "KeyS":1, "KeyD":2, "KeyF":3, "KeyH":4, "KeyG":5, "KeyZ":6,
    "KeyX":7, "KeyC":8, "KeyV":9, "KeyB":11, "KeyQ":12, "KeyW":13, "KeyE":14,
    "KeyR":15, "KeyY":16, "KeyT":17, "Digit1":18, "Digit2":19, "Digit3":20,
    "Digit4":21, "Digit6":22, "Digit5":23, "Equal":24, "Digit9":25, "Digit7":26,
    "Minus":27, "Digit8":28, "Digit0":29, "BracketRight":30, "KeyO":31, "KeyU":32,
    "BracketLeft":33, "KeyI":34, "KeyP":35, "KeyL":37, "KeyJ":38, "Quote":39,
    "KeyK":40, "Semicolon":41, "Backslash":42, "Comma":43, "Slash":44, "KeyN":45,
    "KeyM":46, "Period":47, "Space":49, "Backquote":50, "Backspace":51,
    "Unidentified": 255, "Touch": 254
]

final class Desk: NSTextView, NSTextStorageDelegate {
    var iteration = ""
    var keyCount = 0
    var editCount = 0
    var reply = Reply()
    var previous = ""
    var running = false
    var cancelled: String?
    var requireFocus = false
    var stopReceipt: StopReceipt?

    override func resignFirstResponder() -> Bool {
        guard super.resignFirstResponder() else { return false }
        if !iteration.isEmpty && stopReceipt == nil {
            cancelled = "focus_lost"
            stopReceipt = StopReceipt(type: "resignFirstResponder", time: now(), count: editCount,
                                      keys: keyCount, iteration: iteration)
        }
        return true
    }

    override func keyDown(with event: NSEvent) {
        if !running {
            cancelled = event.keyCode == 53 ? "cancelled" : "unexpected_key"
            return
        }
        guard reply.key == nil,
              let code = physicalCodes.first(where: { $0.value == event.keyCode })?.key,
              let chars = event.characters else {
            reply.error = "unexpected_key"
            return
        }
        let erase = code == "Backspace"
        let kind = erase ? "erase" : code == "Unidentified" ? "composition" : code == "Touch" ? "touch" : "key"
        reply.key = KeyReceipt(iteration: iteration, index: keyCount, key: erase ? code : chars,
                               code: code, shift: event.modifierFlags.contains(.shift),
                               mirror: event.modifierFlags.contains(.option), kind: kind, time: now())
        keyCount += 1
        if erase {
            deleteBackward(nil)
        } else {
            insertText(chars, replacementRange: selectedRange())
        }
    }

    func textStorage(_ textStorage: NSTextStorage, didProcessEditing editedMask: NSTextStorageEditActions,
                     range editedRange: NSRange, changeInLength delta: Int) {
        guard editedMask.contains(.editedCharacters) else { return }
        guard running, reply.key != nil, reply.edit == nil else {
            reply.error = "out_of_order"
            return
        }
        let value = textStorage.string
        let erase = delta < 0
        let data = erase ? nil : String(value.dropFirst(previous.count))
        reply.edit = EditReceipt(iteration: iteration, index: editCount,
                                 type: erase ? "deleteContentBackward" : "insertText",
                                 data: data, value: value, time: now())
        editCount += 1
    }

    override func paste(_ sender: Any?) { cancelled = "blocked_transfer" }
    override func cut(_ sender: Any?) { cancelled = "blocked_transfer" }

    func send(_ request: Request) -> Reply {
        if let cancelled { return Reply(error: cancelled) }
        if requireFocus && window?.isKeyWindow != true { return Reply(error: "focus_lost") }
        if requireFocus && window?.firstResponder !== self { return Reply(error: "focus_lost") }
        reply = Reply()
        if iteration.isEmpty { iteration = request.iteration }
        guard request.iteration == iteration, keyCount < 1536, request.key.utf16.count <= 48,
              let code = physicalCodes[request.code] else { return Reply(error: "stale_target") }
        previous = string
        guard selectedRange() == NSRange(location: previous.utf16.count, length: 0) else {
            return Reply(error: "selection_changed")
        }
        var modifiers = NSEvent.ModifierFlags()
        if request.shift { modifiers.insert(.shift) }
        if request.mirror == true { modifiers.insert(.option) }
        let chars = code == 51 ? "\u{7f}" : request.key
        guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: modifiers,
                                           timestamp: now() / 1000, windowNumber: window?.windowNumber ?? 0,
                                           context: nil, characters: chars, charactersIgnoringModifiers: chars,
                                           isARepeat: false, keyCode: code) else { return Reply(error: "unsupported_input") }
        running = true
        keyDown(with: event)
        running = false
        return reply
    }
}

let app = NSApplication.shared
let visible = CommandLine.arguments.contains("--window")
let probe = CommandLine.arguments.contains("--focus-probe")
let probeWindow: NSWindow? = probe ? NSWindow(contentRect: NSRect(x: 0, y: 0, width: 680, height: 290),
                                               styleMask: [.titled], backing: .buffered, defer: false) : nil
app.setActivationPolicy(visible ? .regular : .prohibited)
let desk = Desk(frame: NSRect(x: 0, y: 0, width: 680, height: 290))
desk.isRichText = false
desk.isAutomaticQuoteSubstitutionEnabled = false
desk.isAutomaticDashSubstitutionEnabled = false
desk.isAutomaticTextReplacementEnabled = false
desk.isContinuousSpellCheckingEnabled = false
desk.textStorage?.delegate = desk
if let window = probeWindow {
    window.contentView?.addSubview(desk)
    window.makeFirstResponder(desk)
}
let encoder = JSONEncoder()
let decoder = JSONDecoder()
func exchange(_ line: String) {
    autoreleasepool {
        let reply: Reply
        if line == "clock" {
            reply = Reply(clock: now(), focused: !visible || desk.window?.isKeyWindow == true)
        } else if line == "transfer", let window = probeWindow, window.firstResponder === desk,
                  window.makeFirstResponder(nil), window.firstResponder !== desk, let stop = desk.stopReceipt {
            reply = Reply(stop: stop)
        } else if line.utf8.count <= 2048, let request = try? decoder.decode(Request.self, from: Data(line.utf8)) {
            reply = desk.send(request)
        } else {
            reply = Reply(error: "invalid_request")
        }
        if let bytes = try? encoder.encode(reply) {
            FileHandle.standardOutput.write(bytes + Data([10]))
        }
    }
}

if visible {
    app.finishLaunching()
    let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 660, height: 300),
                          styleMask: [.titled, .closable], backing: .buffered, defer: false)
    window.title = "Key Tempo   ·   AppKit bot   ·   Esc to stop"
    window.center()
    desk.frame = NSRect(x: 20, y: 20, width: 620, height: 260)
    desk.font = .monospacedSystemFont(ofSize: 21, weight: .medium)
    desk.textContainerInset = NSSize(width: 10, height: 12)
    desk.requireFocus = true
    window.contentView?.addSubview(desk)
    app.activate(ignoringOtherApps: true)
    window.makeKeyAndOrderFront(nil)
    window.makeFirstResponder(desk)
    let token = NotificationCenter.default.addObserver(forName: NSWindow.didResignKeyNotification,
                                                       object: window, queue: .main) { _ in
        desk.cancelled = "focus_lost"
    }
    DispatchQueue.global().async {
        while let line = readLine() {
            DispatchQueue.main.sync { exchange(line) }
        }
        DispatchQueue.main.async { app.terminate(nil) }
    }
    DispatchQueue.main.async {
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(desk)
    }
    app.run()
    NotificationCenter.default.removeObserver(token)
} else {
    while let line = readLine() { exchange(line) }
}
