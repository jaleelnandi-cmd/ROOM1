$filePath = ".\src\app\page.tsx"
$content = Get-Content -Path $filePath -Raw -Encoding UTF8

# 1. Remove any injected <label ...>Assign to Client / Property</label> ... </select> blocks
$content = [regex]::Replace(
    $content,
    '(?s)<label className="block text-sm font-medium mb-1">Assign to Client / Property</label>\s*<select name="clientId"[^>]*>.*?</select>',
    ''
)

# 2. Repair the broken useState line if it got split around (emptyForm);
$content = [regex]::Replace(
    $content,
    '(?s)(const \[form,\s*setForm\]\s*=\s*useState<FormValues>)\s*\(emptyForm\);',
    '$1(emptyForm);'
)

# 3. Enhance the Add User property dropdown to show Client Admin details clearly
$oldOption = '{visibleProperties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}'
$newOption = '{visibleProperties.map((p) => { const clientAdmin = data.accounts.find((acc) => acc.role === "client" && acc.propertyId === p.id); return <option key={p.id} value={p.id}>{p.name}{clientAdmin ? ` - Admin: ${clientAdmin.name} (@${clientAdmin.username})` : ""}</option>; })}'

if ($content.Contains($oldOption)) {
    $content = $content.Replace($oldOption, $newOption)
}

Set-Content -Path $filePath -Value $content -Encoding UTF8
Write-Host "Repaired src/app/page.tsx cleanly!" -ForegroundColor Green
