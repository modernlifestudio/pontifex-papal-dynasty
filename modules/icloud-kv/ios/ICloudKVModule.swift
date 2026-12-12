import ExpoModulesCore
import Foundation

/// Thin bridge over NSUbiquitousKeyValueStore. Without the iCloud entitlement or a signed-in
/// iCloud account the store simply stays local, so every call is safe.
public class ICloudKVModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ICloudKV")

    Function("isAvailable") { () -> Bool in
      return FileManager.default.ubiquityIdentityToken != nil
    }

    Function("getString") { (key: String) -> String? in
      return NSUbiquitousKeyValueStore.default.string(forKey: key)
    }

    Function("setString") { (key: String, value: String) -> Bool in
      NSUbiquitousKeyValueStore.default.set(value, forKey: key)
      return NSUbiquitousKeyValueStore.default.synchronize()
    }

    Function("synchronize") { () -> Bool in
      return NSUbiquitousKeyValueStore.default.synchronize()
    }
  }
}
