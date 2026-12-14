$targets = Get-ChildItem -Path .\src -Recurse -Include *.ts,*.tsx -ErrorAction SilentlyContinue
if (-not $targets) { $targets = Get-ChildItem -Path . -Recurse -Include *.ts,*.tsx -Exclude node_modules,.next }

$updated = 0
foreach ($file in $targets) {
    $content = Get-Content -Path $file.FullName -Raw -Encoding UTF8
    if ($content -match "Add User" -and $content -notmatch "Assign to Client / Property") {
        $dropdownBlock = @"
<label className="block text-sm font-medium mb-1">Assign to Client / Property</label>
<select name="clientId" required className="w-full border rounded px-3 py-2 mb-3">
  <option value="">Select Client / Property</option>
  {(clients ?? []).map((c: any) => (
    <option key={c.id} value={c.id}>
      {(c.propertyName || c.name || "Property")} {c.adminName ? `- ${c.adminName}` : ""}
    </option>
  ))}
</select>
"@
        $newContent = $content -replace '(?i)(<form[^>]*>)', "`$1`n$dropdownBlock"
        if ($newContent -ne $content) {
            Set-Content -Path $file.FullName -Value $newContent -Encoding UTF8
            Write-Host "Updated form in: $($file.FullName)" -ForegroundColor Green
            $updated++
        }
    }
}
Write-Host "Total updated files: $updated" -ForegroundColor Cyan
