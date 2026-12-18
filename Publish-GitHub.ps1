# Optional one-time import for the extracted release on Windows.
param([ValidateSet('private','public')][string]$Visibility='private')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
function Invoke-CodeCityStep {
    param([string] $Command, [string[]] $Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {throw "$Command did not complete. Check the output above."}
}
Get-Command git,gh -ErrorAction Stop | Out-Null
if (Test-Path .git) {throw 'This helper expects the fresh extracted project. Use your existing Git remote for subsequent pushes.'}
gh auth status --hostname github.com 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {Invoke-CodeCityStep gh @('auth','login','--hostname','github.com','--web','--git-protocol','https')}
$Owner = gh api user --jq .login
if ($LASTEXITCODE -ne 0 -or !$Owner) {throw 'GitHub account unavailable.'}
$Confirm=Read-Host "Create a $Visibility repository named $Owner/CodeCity with the project files? Enter the account name to confirm"
if ($Confirm -ne $Owner) {throw 'Cancelled.'}
Invoke-CodeCityStep git @('init','-b','main')
$Files=Get-Content -LiteralPath '.release-files'
foreach($File in $Files){
 if (!(Test-Path -LiteralPath $File -PathType Leaf)) {throw "Missing source file $File"}
}
Invoke-CodeCityStep git (@('add','--')+$Files)
Invoke-CodeCityStep git @('-c',"user.name=$Owner",'-c',"user.email=$Owner@users.noreply.github.com",'commit','-m','Build CodeCity waterfront and GitHub community')
Invoke-CodeCityStep gh @('repo','create',"$Owner/CodeCity","--$Visibility",'--source=.','--remote=origin','--push','--description','Explore GitHub profiles as interactive 3D cities')
