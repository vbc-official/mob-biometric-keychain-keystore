<#
.SYNOPSIS
PowerShell runner for standalone skill repository mob-biometric-keychain-keystore.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/mob-biometric-keychain-keystore'
)

$ErrorActionPreference = 'Stop'
$SkillId = '084'
$SkillSlug = 'mob-biometric-keychain-keystore'
$RepoUrl = 'https://github.com/vbc-official/mob-biometric-keychain-keystore.git'

$RequiredInputs = @(
    @{ Field = 'Secret Types'; Detail = 'Access/refresh tokens, PIN hashes, or SQLCipher DB master keys.' },
    @{ Field = 'Biometric Policy'; Detail = 'Biometric-only vs device passcode fallback, and invalidation on new enrollment.' },
    @{ Field = 'Accessibility Level'; Detail = 'WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync.' },
    @{ Field = 'Platform Targets'; Detail = 'iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore.' }
)
$Checklist = @(
    'Hardware-backed Keychain and Android Keystore storage wrapper.',
    'Crypto-bound biometric prompt flow with enrollment-change invalidation handling.',
    'Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags).',
    'Verified storage audit confirming zero plaintext secrets on disk.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Securing Tokens with Biometrics, iOS Keychain, and Android Keystore'
            Category = 'Mobile, Desktop & Extensions'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
