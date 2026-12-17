$p = "src\app\page.tsx"
Copy-Item $p "$p.bak_pwd" -Force
$raw = [System.IO.File]::ReadAllText($p)
$nl = if ($raw.Contains("`r`n")) { "`r`n" } else { "`n" }
$t = $raw -replace "`r`n", "`n"

if ($t -notmatch "showLoginPassword") {
  $targetState = 'const [loginPassword, setLoginPassword] = useState("");'
  if ($t.Contains($targetState)) {
    $t = $t.Replace($targetState, $targetState + "`n  const [showLoginPassword, setShowLoginPassword] = useState(false);")
  }
}

$old = "<input`n                  autoComplete=`"current-password`"`n                  placeholder=`"Enter your password`"`n                  type=`"password`"`n                  value={loginPassword}`n                  onChange={(e) => setLoginPassword(e.target.value)}`n                  required`n                />"

$new = "<div style={{ position: `"relative`", display: `"flex`", alignItems: `"center`", width: `"100%`" }}>`n                  <input autoComplete=`"current-password`" autoCapitalize=`"none`" autoCorrect=`"off`" spellCheck={false} placeholder=`"Enter your password`" type={showLoginPassword ? `"text`" : `"password`"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required style={{ width: `"100%`", paddingRight: `"48px`" }} />`n                  <button type=`"button`" onClick={() => setShowLoginPassword((v) => !v)} aria-label={showLoginPassword ? `"Hide password`" : `"Show password`"} style={{ position: `"absolute`", right: `"8px`", background: `"transparent`", border: 0, cursor: `"pointer`", fontSize: `"12px`", fontWeight: 600, color: `"#475569`", padding: `"4px 6px`" }}>{showLoginPassword ? `"Hide`" : `"View`"}</button>`n                </div>"

if ($t.Contains($old)) {
  $t = $t.Replace($old, $new)
  [System.IO.File]::WriteAllText($p, ($t -replace "`n", $nl), [System.Text.UTF8Encoding]::new($false))
  Write-Output "DONE_UPDATED"
} else {
  Write-Output "NOT_MATCHED"
}
