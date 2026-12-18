import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
