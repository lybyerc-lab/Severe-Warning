import XCTest
// Everything it learns is printed as text, so the run's own log is the whole result.
class Phone: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
  let dev = XCUIDevice.shared
  func say(_ s: String) { print("READ \(name) | " + s.replacingOccurrences(of: "\n", with: " ; ")) }
  func labels(_ a: XCUIApplication, _ what: String) {
    var seen: [String] = []
    for m in a.debugDescription.components(separatedBy: "label: '").dropFirst() { let l = String(m.prefix(while: { $0 != "'" })); if !l.isEmpty && !seen.contains(l) { seen.append(l) } }
    say(what + ": " + seen.prefix(90).joined(separator: " / ")) }
  func tapFirst(_ a: XCUIApplication, _ names: [String], _ t: Double = 2) -> Bool {
    for s in names { let q = a.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", s, s))
      if q.firstMatch.waitForExistence(timeout: t) { let e = q.allElementsBoundByIndex.first(where: { $0.isHittable }) ?? q.firstMatch
        say("tapped \(s) at \(e.frame)"); e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); return true } }
    say("nothing called \(names)"); return false }
  func frames(_ a: XCUIApplication, _ names: [String]) {
    for s in names { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", s)).firstMatch
      say("where is \(s): " + (e.exists ? "\(e.frame)" : "nowhere")) } ; say("screen \(a.frame)") }
  func turn(_ o: UIDeviceOrientation) { dev.orientation = o; sleep(4) }
  func open(_ url: String, _ wait: UInt32) {
    dev.orientation = .portrait; safari.launch(); sleep(3); _ = tapFirst(safari, ["Continue", "Not Now"], 1)
    safari.open(URL(string: url)!); sleep(wait) }
  func addHome() {
    labels(safari, "safari")
    if !tapFirst(safari, ["ShareButton", "Share"]) {
      _ = tapFirst(safari, ["MoreMenuButton", "More", "PageFormatMenuButton", "Page Menu"]); sleep(2); labels(safari, "page menu")
      _ = tapFirst(safari, ["Share", "Share…"]) }
    sleep(3); labels(safari, "share sheet")
    if !tapFirst(safari, ["Add to Home Screen"]) {
      if tapFirst(safari, ["View More", "More", "Edit Actions…"]) { sleep(2); labels(safari, "after view more") }
      if !tapFirst(safari, ["Add to Home Screen"]) { safari.swipeUp(); sleep(2); labels(safari, "after swipe"); _ = tapFirst(safari, ["Add to Home Screen"]) } }
    sleep(4); labels(safari, "add screen"); _ = tapFirst(safari, ["Add"]); sleep(4); dev.press(.home); sleep(2) }
  func icon(_ s: String) -> XCUIElement? {
    let i = board.icons.matching(NSPredicate(format: "label CONTAINS[c] %@", s)).firstMatch
    for _ in 0..<4 { if i.waitForExistence(timeout: 2) && i.isHittable { return i }; board.swipeLeft(); sleep(1) }
    labels(board, "home without \(s)"); XCTFail("no icon"); return nil }
}
final class Probe: Phone {
  func testRun() throws {
    open("http://localhost:8123/", 6); labels(safari, "tab upright"); turn(.landscapeLeft); labels(safari, "tab sideways"); safari.swipeUp(); sleep(2); labels(safari, "tab sideways after swipe")
    turn(.portrait); addHome()
    guard let i = icon("SWProbe") else { return }
    i.tap(); sleep(6); labels(web, "home upright"); turn(.landscapeLeft); labels(web, "home turned left"); turn(.landscapeRight); labels(web, "home turned right")
    dev.press(.home); sleep(2); web.terminate(); turn(.landscapeLeft)
    if let i = icon("SWProbe") { i.tap(); sleep(9); _ = web.staticTexts.firstMatch.waitForExistence(timeout: 8); labels(web, "home started sideways"); turn(.portrait); turn(.landscapeLeft); labels(web, "home after a turn") }
  }
}
final class Agame: Phone {
  func testRun() throws {
    open("http://localhost:8123/seed.html", 35); turn(.landscapeLeft); labels(safari, "game tab"); frames(safari, ["Go live", "Fill the screen", "Weather map", "Moo-Lah shop"]); _ = tapFirst(safari, ["Fill the screen"]); sleep(2); labels(safari, "game card"); frames(safari, ["Got it"])
    turn(.portrait); _ = tapFirst(safari, ["Got it"]); sleep(1); addHome()
    guard let i = icon("Severe") else { return }
    i.tap(); sleep(35); turn(.landscapeLeft); labels(web, "game from home"); frames(web, ["Go live", "Fill the screen", "Weather map", "Moo-Lah shop"])
    _ = tapFirst(web, ["Go live"]); sleep(9); labels(web, "game paper"); frames(web, ["Start the storm"])
    dev.press(.home); sleep(2); web.terminate(); turn(.landscapeLeft)
    if let i = icon("Severe") { i.tap(); sleep(35); labels(web, "game started sideways"); frames(web, ["Go live", "Fill the screen"]) }
  }
}
