---
name: mob-biometric-keychain-keystore
description: >-
  Use when: Storing OAuth refresh tokens, session keys, or local database encryption keys securely. Protects authentication tokens, encryption keys, and sensitive user data using hardware-backed iOS Keychain, Android Keystore, and biometric authentication. Produces: Hardware-backed Keychain and Android Keystore storage wrapper. | Kích hoạt khi cần: Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore - Bảo vệ token xác thực, khóa mã hóa và dữ liệu nhạy cảm bằng phần cứng iOS Keychain, Android Keystore và xác thực sinh trắc học..
---

# Securing Tokens with Biometrics, iOS Keychain, and Android Keystore (Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Mobile, Desktop & Extensions | **Repository:** `vbc-official/mob-biometric-keychain-keystore`
> **VI Summary:** Bảo vệ token xác thực, khóa mã hóa và dữ liệu nhạy cảm bằng phần cứng iOS Keychain, Android Keystore và xác thực sinh trắc học.

## 1. When to Use / Khi nào kích hoạt
- Storing OAuth refresh tokens, session keys, or local database encryption keys securely.
- Adding Face ID, Touch ID, or Android BiometricPrompt gating to sensitive actions.
- Auditing mobile apps for insecure plaintext storage in UserDefaults, SharedPreferences, or AsyncStorage.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Never store secrets or tokens in UserDefaults, SharedPreferences, AsyncStorage, or unencrypted SQLite.
- Bind biometric unlock to cryptographic Keychain/Keystore keys rather than relying on a boolean UI callback.
- Enforce explicit fallback policies and handle biometric enrollment changes safely.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Secret Types** | Access/refresh tokens, PIN hashes, or SQLCipher DB master keys. |
| **Biometric Policy** | Biometric-only vs device passcode fallback, and invalidation on new enrollment. |
| **Accessibility Level** | WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync. |
| **Platform Targets** | iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Classify Secrets and Access Control
  - Separate background-accessible tokens (AfterFirstUnlockThisDeviceOnly) from foreground secrets (WhenUnlockedThisDeviceOnly).
  - Disallow iCloud/Google Auto Backup for sensitive auth key material.

### Step 2: Implement iOS Keychain with SecAccessControl
  - Create Keychain items with kSecAttrAccessibleWhenUnlockedThisDeviceOnly and SecAccessControlCreateWithFlags (.biometryCurrentSet).
  - Use LAContext for user-presence prompts and handle errSecUserCancel and errSecAuthFailed.

### Step 3: Implement Android Keystore with BiometricPrompt
  - Generate AES-256-GCM keys in AndroidKeyStore with setUserAuthenticationRequired(true) and StrongBox fallback.
  - Pass a BiometricPrompt.CryptoObject(cipher) so OS biometric success unlocks the actual decryption key.

### Step 4: Handle Enrollment Changes and Key Invalidation
  - Catch KeyPermanentlyInvalidatedException (Android) and errSecItemNotFound (iOS) when biometrics change.
  - Clear stale tokens and require full password/OAuth re-authentication on invalidation.

### Step 5: Audit Storage and Cleardown on Logout
  - Verify via device file inspection that no tokens remain in plist, XML prefs, or logs.
  - Ensure logout deletes Keychain/Keystore entries and revokes server refresh tokens.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Always use *ThisDeviceOnly Keychain accessibility attributes for device-bound session secrets.
- Use BIOMETRIC_STRONG (Class 3) on Android whenever gating a CryptoObject.
- Never treat a boolean success callback from a biometric prompt as proof of security without CryptoObject/Keychain ACL binding.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Storing JWTs in AsyncStorage or SharedPreferences because it is convenient.
- [!] Leaving Keychain items intact after app uninstall on iOS without handling stale-session detection.
- [!] Crashing on devices without enrolled biometrics or hardware StrongBox support.

### Verification Checklist
- [ ] Hardware-backed Keychain and Android Keystore storage wrapper.
- [ ] Crypto-bound biometric prompt flow with enrollment-change invalidation handling.
- [ ] Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags).
- [ ] Verified storage audit confirming zero plaintext secrets on disk.
