import XCTest
final class Game: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let out = "/tmp/simout/game-"
  var n = 0
  func shot(_ s: String) { n += 1; try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: out + String(format: "%02d-", n) + s + ".png")) }
  func tree(_ a: XCUIApplication, _ s: String) { try? a.debugDescription.write(toFile: out + s + ".txt", atomically: true, encoding: .utf8) }
  func tapFirst(_ a: XCUIApplication, _ names: [String], _ t: Double = 4) -> Bool {
    for s in names { let q = a.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", s, s))
      if q.firstMatch.waitForExistence(timeout: t) { let e = q.allElementsBoundByIndex.first(where: { $0.isHittable }) ?? q.firstMatch
        e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); return true } }
    return false }
  func testRun() throws {
    continueAfterFailure = true
    let dev = XCUIDevice.shared
    dev.orientation = .portrait
    safari.launch(); sleep(3); _ = tapFirst(safari, ["Continue", "Not Now"], 2)
    safari.open(URL(string: "http://localhost:8123/seed.html")!); sleep(35)
    shot("portrait")
    dev.orientation = .landscapeLeft; sleep(5); shot("tab-landscape")
    safari.swipeUp(); sleep(2); shot("tab-after-swipe")
    _ = tapFirst(safari, ["Fill the screen"], 5); sleep(2); shot("tab-card")
    dev.orientation = .portrait; sleep(3); shot("card-portrait")
    _ = tapFirst(safari, ["Got it"], 3); sleep(1)
    if !tapFirst(safari, ["Share", "ShareButton"], 3) { _ = tapFirst(safari, ["More", "MoreMenuButton", "PageFormatMenuButton", "Page Menu"], 3); sleep(2); shot("menu"); _ = tapFirst(safari, ["Share", "Share…"], 3) }
    sleep(3); shot("share")
    if !tapFirst(safari, ["Add to Home Screen"], 2) { _ = tapFirst(safari, ["View More", "More"], 3); sleep(2); shot("share-more")
      if !tapFirst(safari, ["Add to Home Screen"], 3) { safari.swipeUp(); sleep(2); shot("share-up"); _ = tapFirst(safari, ["Add to Home Screen"], 3) } }
    sleep(4); shot("add"); tree(safari, "add")
    _ = tapFirst(safari, ["Add"], 4); sleep(4)
    dev.press(.home); sleep(2)
    let icon = board.icons.matching(NSPredicate(format: "label CONTAINS[c] 'Severe'")).firstMatch
    for _ in 0..<3 { if icon.waitForExistence(timeout: 2) && icon.isHittable { break }; board.swipeLeft(); sleep(1) }
    shot("home"); tree(board, "home")
    icon.tap(); sleep(35); shot("app-portrait")
    dev.orientation = .landscapeLeft; sleep(5); shot("app-landscape")
    dev.orientation = .portrait; sleep(3); dev.orientation = .landscapeRight; sleep(4); shot("app-landscape-other-way")
    let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    _ = tapFirst(web, ["Go live"], 5); sleep(10); shot("app-paper")
    web.coordinate(withNormalizedOffset: CGVector(dx: 0.4, dy: 0.5)).tap(); sleep(6); shot("app-opening")
    _ = tapFirst(web, ["Skip", "SKIP", "cinematicSkipBtn"], 3); sleep(8); shot("app-playing")
    dev.press(.home); sleep(2); web.terminate(); sleep(2)
    dev.orientation = .landscapeLeft; sleep(2)
    icon.tap(); sleep(35); shot("app-launched-landscape")
    dev.orientation = .portrait; sleep(3); dev.orientation = .landscapeLeft; sleep(5); shot("app-after-turn")
  }
}
