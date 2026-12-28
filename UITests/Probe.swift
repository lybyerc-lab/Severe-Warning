import XCTest
final class Probe: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let out = "/tmp/simout/"
  var n = 0
  func shot(_ s: String) { n += 1; try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: out + String(format: "%02d-", n) + s + ".png")) }
  func tree(_ a: XCUIApplication, _ s: String) { try? a.debugDescription.write(toFile: out + s + ".txt", atomically: true, encoding: .utf8) }
  func tapFirst(_ a: XCUIApplication, _ names: [String], _ t: Double = 4) -> Bool {
    for s in names { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", s, s)).firstMatch
      if e.waitForExistence(timeout: t) { if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }; return true } }
    return false }
  func testRun() throws {
    continueAfterFailure = true
    let dev = XCUIDevice.shared
    dev.orientation = .portrait
    safari.activate(); sleep(8)
    _ = tapFirst(safari, ["Continue", "Not Now"], 2)
    shot("safari-portrait"); tree(safari, "safari-portrait")
    dev.orientation = .landscapeLeft; sleep(4); shot("safari-landscape"); tree(safari, "safari-landscape")
    dev.orientation = .portrait; sleep(3)
    if !tapFirst(safari, ["Share", "ShareButton"], 3) {
      _ = tapFirst(safari, ["More", "MoreMenuButton", "PageFormatMenuButton", "Page Menu"], 3); sleep(2); shot("menu"); tree(safari, "menu")
      _ = tapFirst(safari, ["Share", "Share…"], 3) }
    sleep(3); shot("share"); tree(safari, "share")
    if tapFirst(safari, ["View More", "More"], 3) { sleep(2); shot("share-more"); tree(safari, "share-more") }
    if !tapFirst(safari, ["Add to Home Screen"], 3) { safari.swipeUp(); sleep(2); shot("share-up"); _ = tapFirst(safari, ["Add to Home Screen"], 3) }
    sleep(4); shot("add"); tree(safari, "add")
    _ = tapFirst(safari, ["Add"], 4); sleep(4); shot("home"); tree(board, "home")
    dev.press(.home); sleep(2)
    let icon = board.icons.matching(NSPredicate(format: "label CONTAINS[c] 'SWProbe' OR label CONTAINS[c] 'Severe'")).firstMatch
    for _ in 0..<3 { if icon.waitForExistence(timeout: 2) && icon.isHittable { break }; board.swipeLeft(); sleep(1) }
    shot("home2")
    icon.tap(); sleep(8); shot("app-portrait")
    dev.orientation = .landscapeLeft; sleep(4); shot("app-rotated-left")
    dev.orientation = .landscapeRight; sleep(4); shot("app-rotated-right")
    dev.press(.home); sleep(2); 
    let web = XCUIApplication(bundleIdentifier: "com.apple.webapp"); tree(web, "webapp"); 
    for id in ["com.apple.webapp", "com.apple.WebAppHost"] { XCUIApplication(bundleIdentifier: id).terminate() }
    sleep(2); dev.orientation = .landscapeLeft; sleep(3); shot("home-landscape")
    if icon.exists { icon.tap(); sleep(9); shot("app-launched-landscape")
      dev.orientation = .portrait; sleep(3); dev.orientation = .landscapeLeft; sleep(4); shot("app-after-turn") }
  }
}
