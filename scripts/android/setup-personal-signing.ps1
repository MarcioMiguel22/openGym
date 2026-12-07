# Configurar uma chave Android própria, localmente, uma única vez.
# Requer Java JDK 21 e GitHub CLI (gh), com acesso de administrador ao repositório.
# Não execute numa máquina partilhada. Nunca envie o ficheiro JKS ou a palavra-passe pelo chat.
$ErrorActionPreference = 'Stop'
$repo = 'MarcioMiguel22/openGym'
$alias = 'opengym'
$dir = Join-Path $env:USERPROFILE '.opengym-signing'
$key = Join-Path $dir 'opengym-release.jks'
if (-not (Get-Command keytool -ErrorAction SilentlyContinue)) { throw 'Instale o Java JDK 21 e coloque keytool no PATH.' }
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Instale o GitHub CLI (gh).' }
gh auth status --hostname github.com
if ($LASTEXITCODE -ne 0) {
  gh auth login --hostname github.com --web
  if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel autenticar no GitHub.' }
}
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$secret = Read-Host 'Palavra-passe forte da chave (guarde-a no seu gestor de palavras-passe)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:OPENGYM_LOCAL_SIGNING_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  if ($env:OPENGYM_LOCAL_SIGNING_PASSWORD.Length -lt 12) { throw 'Use uma palavra-passe com pelo menos 12 caracteres.' }
  if (-not (Test-Path $key)) {
    $confirmation = Read-Host 'Confirme a palavra-passe' -AsSecureString
    $confirmPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($confirmation)
    try {
      if ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($confirmPtr) -cne $env:OPENGYM_LOCAL_SIGNING_PASSWORD) { throw 'As palavras-passe nao coincidem.' }
    } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($confirmPtr) }
    keytool -genkeypair -storetype PKCS12 -keystore $key -alias $alias -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=openGym Personal Android, O=openGym' -storepass:env OPENGYM_LOCAL_SIGNING_PASSWORD -keypass:env OPENGYM_LOCAL_SIGNING_PASSWORD
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar a chave.' }
  }
  keytool -list -keystore $key -alias $alias -storepass:env OPENGYM_LOCAL_SIGNING_PASSWORD
  if ($LASTEXITCODE -ne 0) { throw 'Chave ou palavra-passe invalida.' }
  [Convert]::ToBase64String([IO.File]::ReadAllBytes($key)) | gh secret set ANDROID_KEYSTORE_B64 --repo $repo
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao guardar ANDROID_KEYSTORE_B64.' }
  $env:OPENGYM_LOCAL_SIGNING_PASSWORD | gh secret set ANDROID_KEYSTORE_PASSWORD --repo $repo
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao guardar ANDROID_KEYSTORE_PASSWORD.' }
  $alias | gh secret set ANDROID_KEY_ALIAS --repo $repo
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao guardar ANDROID_KEY_ALIAS.' }
  gh secret list --repo $repo
  if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel confirmar os nomes dos segredos.' }
  Write-Host "Chave guardada em $key. Faca uma copia de seguranca privada e guarde a palavra-passe."
  Write-Host 'Para pedir a primeira publicacao assinada:'
  Write-Host 'gh workflow run custom-android.yml --repo MarcioMiguel22/openGym --ref main -f publish=true'
} finally {
  Remove-Item Env:OPENGYM_LOCAL_SIGNING_PASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
