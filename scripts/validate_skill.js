#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "084",
  "slug": "mob-biometric-keychain-keystore",
  "title": "Securing Tokens with Biometrics, iOS Keychain, and Android Keystore",
  "description": "Protects authentication tokens, encryption keys, and sensitive user data using hardware-backed iOS Keychain, Android Keystore, and biometric authentication.",
  "category": "Mobile, Desktop & Extensions",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Secret Types",
      "detail": "Access/refresh tokens, PIN hashes, or SQLCipher DB master keys."
    },
    {
      "field": "Biometric Policy",
      "detail": "Biometric-only vs device passcode fallback, and invalidation on new enrollment."
    },
    {
      "field": "Accessibility Level",
      "detail": "WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync."
    },
    {
      "field": "Platform Targets",
      "detail": "iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Classify Secrets and Access Control",
      "actions": [
        "Separate background-accessible tokens (AfterFirstUnlockThisDeviceOnly) from foreground secrets (WhenUnlockedThisDeviceOnly).",
        "Disallow iCloud/Google Auto Backup for sensitive auth key material."
      ]
    },
    {
      "stepTitle": "Implement iOS Keychain with SecAccessControl",
      "actions": [
        "Create Keychain items with kSecAttrAccessibleWhenUnlockedThisDeviceOnly and SecAccessControlCreateWithFlags (.biometryCurrentSet).",
        "Use LAContext for user-presence prompts and handle errSecUserCancel and errSecAuthFailed."
      ]
    },
    {
      "stepTitle": "Implement Android Keystore with BiometricPrompt",
      "actions": [
        "Generate AES-256-GCM keys in AndroidKeyStore with setUserAuthenticationRequired(true) and StrongBox fallback.",
        "Pass a BiometricPrompt.CryptoObject(cipher) so OS biometric success unlocks the actual decryption key."
      ]
    },
    {
      "stepTitle": "Handle Enrollment Changes and Key Invalidation",
      "actions": [
        "Catch KeyPermanentlyInvalidatedException (Android) and errSecItemNotFound (iOS) when biometrics change.",
        "Clear stale tokens and require full password/OAuth re-authentication on invalidation."
      ]
    },
    {
      "stepTitle": "Audit Storage and Cleardown on Logout",
      "actions": [
        "Verify via device file inspection that no tokens remain in plist, XML prefs, or logs.",
        "Ensure logout deletes Keychain/Keystore entries and revokes server refresh tokens."
      ]
    }
  ],
  "rules": [
    "Always use *ThisDeviceOnly Keychain accessibility attributes for device-bound session secrets.",
    "Use BIOMETRIC_STRONG (Class 3) on Android whenever gating a CryptoObject.",
    "Never treat a boolean success callback from a biometric prompt as proof of security without CryptoObject/Keychain ACL binding."
  ],
  "pitfalls": [
    "Storing JWTs in AsyncStorage or SharedPreferences because it is convenient.",
    "Leaving Keychain items intact after app uninstall on iOS without handling stale-session detection.",
    "Crashing on devices without enrolled biometrics or hardware StrongBox support."
  ],
  "checklist": [
    "Hardware-backed Keychain and Android Keystore storage wrapper.",
    "Crypto-bound biometric prompt flow with enrollment-change invalidation handling.",
    "Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags).",
    "Verified storage audit confirming zero plaintext secrets on disk."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
