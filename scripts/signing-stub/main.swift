// Never installed. Xcode only issues a provisioning profile while building a
// project, and this Mac cannot build the real one.
import UIKit

final class AppDelegate: UIResponder, UIApplicationDelegate {}

UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(AppDelegate.self))
