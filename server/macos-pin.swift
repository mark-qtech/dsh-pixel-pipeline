import Cocoa
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKUIDelegate {
  var window: NSWindow!
  var webView: WKWebView!
  let startUrl: String
  let initWidth: CGFloat
  let initHeight: CGFloat

  init(startUrl: String, width: CGFloat, height: CGFloat) {
    self.startUrl = startUrl
    self.initWidth = width
    self.initHeight = height
    super.init()
  }

  func applicationDidFinishLaunching(_ notification: Notification) {
    NSApp.setActivationPolicy(.accessory)
    setupEditMenu()

    let screen = NSScreen.main ?? NSScreen.screens.first
    let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
    let w = min(max(340, initWidth), max(340, visible.width - 24))
    let h = min(max(240, initHeight), max(240, visible.height - 24))
    let x = visible.maxX - w - 20
    let y = visible.maxY - h - 20

    let frame = NSRect(x: x, y: y, width: w, height: h)
    window = NSWindow(
      contentRect: frame,
      styleMask: [.titled, .closable, .resizable, .miniaturizable],
      backing: .buffered,
      defer: false
    )
    window.title = "像素世界 · 置顶"
    window.level = .floating
    window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
    window.minSize = NSSize(width: 340, height: 240)
    window.isReleasedWhenClosed = false
    window.delegate = self

    let cfg = WKWebViewConfiguration()
    webView = WKWebView(frame: window.contentView?.bounds ?? frame, configuration: cfg)
    webView.autoresizingMask = [.width, .height]
    webView.uiDelegate = self
    window.contentView = webView

    if let url = URL(string: startUrl) {
      webView.load(URLRequest(url: url))
    }

    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    startStdinLoop()
  }

  func setupEditMenu() {
    let mainMenu = NSMenu()
    let appItem = NSMenuItem()
    let appMenu = NSMenu()
    appMenu.addItem(withTitle: "关闭置顶窗", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "w")
    appItem.submenu = appMenu
    mainMenu.addItem(appItem)

    let editItem = NSMenuItem()
    let editMenu = NSMenu(title: "Edit")
    editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
    editMenu.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
    editMenu.addItem(NSMenuItem.separator())
    editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
    editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
    editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
    editItem.submenu = editMenu
    mainMenu.addItem(editItem)

    NSApp.mainMenu = mainMenu
  }

  func windowWillClose(_ notification: Notification) {
    NSApp.terminate(nil)
  }

  func webView(
    _ webView: WKWebView,
    runJavaScriptAlertPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping () -> Void
  ) {
    let alert = NSAlert()
    alert.messageText = "像素世界"
    alert.informativeText = message
    alert.addButton(withTitle: "好")
    alert.runModal()
    completionHandler()
  }

  func webView(
    _ webView: WKWebView,
    runJavaScriptConfirmPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping (Bool) -> Void
  ) {
    let alert = NSAlert()
    alert.messageText = "像素世界"
    alert.informativeText = message
    alert.addButton(withTitle: "确定")
    alert.addButton(withTitle: "取消")
    let resp = alert.runModal()
    completionHandler(resp == .alertFirstButtonReturn)
  }

  func handleCommand(_ obj: [String: Any]) {
    guard let cmd = obj["cmd"] as? String else { return }
    if cmd == "close" {
      NSApp.terminate(nil)
      return
    }
    if cmd == "focus" {
      window.level = .floating
      window.makeKeyAndOrderFront(nil)
      NSApp.activate(ignoringOtherApps: true)
      return
    }
    if cmd == "resize" {
      let reqW = (obj["width"] as? NSNumber)?.doubleValue ?? Double(initWidth)
      let reqH = (obj["height"] as? NSNumber)?.doubleValue ?? Double(initHeight)
      let screen = window.screen ?? NSScreen.main ?? NSScreen.screens.first
      let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
      let w = min(max(340.0, CGFloat(reqW)), max(340.0, visible.width - 16))
      let h = min(max(240.0, CGFloat(reqH)), max(240.0, visible.height - 16))
      let cur = window.frame
      var x = cur.maxX - w
      var y = cur.maxY - h
      x = max(visible.minX + 8, min(visible.maxX - w - 8, x))
      y = max(visible.minY + 8, min(visible.maxY - h - 8, y))
      window.level = .floating
      window.setFrame(NSRect(x: x, y: y, width: w, height: h), display: true, animate: true)
      window.orderFrontRegardless()
    }
  }

  func startStdinLoop() {
    let handle = FileHandle.standardInput
    let thread = Thread { [weak self] in
      var buffer = Data()
      while true {
        let chunk = handle.availableData
        if chunk.isEmpty {
          DispatchQueue.main.async {
            NSApp.terminate(nil)
          }
          break
        }
        buffer.append(chunk)
        while let newlineIndex = buffer.firstIndex(of: 0x0A) {
          let lineData = buffer.subdata(in: 0..<newlineIndex)
          buffer.removeSubrange(0...newlineIndex)
          guard !lineData.isEmpty,
                let obj = try? JSONSerialization.jsonObject(with: lineData) as? [String: Any] else {
            continue
          }
          DispatchQueue.main.async {
            self?.handleCommand(obj)
          }
        }
      }
    }
    thread.name = "dsh-pixel-world-stdin"
    thread.start()
  }
}

let args = CommandLine.arguments
let startUrl = args.count > 1 ? args[1] : "about:blank"
let initW = args.count > 2 ? CGFloat(Double(args[2]) ?? 520) : 520
let initH = args.count > 3 ? CGFloat(Double(args[3]) ?? 350) : 350

let app = NSApplication.shared
let delegate = AppDelegate(startUrl: startUrl, width: initW, height: initH)
app.delegate = delegate
app.run()
