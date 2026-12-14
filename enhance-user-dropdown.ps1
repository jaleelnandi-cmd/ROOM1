$filePath = ".\src\app\page.tsx"
$content = Get-Content -Path $filePath -Raw -Encoding UTF8

$oldOption = '{visibleProperties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}'
$newOption = '{visibleProperties.map((p) => { const clientAdmin = data.accounts.find((acc) => acc.role === "client" && acc.propertyId === p.id); return <option key={p.id} value={p.id}>{p.name}{clientAdmin ? ` — Admin: ${clientAdmin.name} (@${clientAdmin.username})` : ""}</option>; })}'

if ($content.Contains($oldOption)) {
    $content = $content.Replace($oldOption, $newOption)
    Set-Content -Path $filePath -Value $content -Encoding UTF8
    Write-Host "Updated Add User property dropdown with Client Admin info!" -ForegroundColor Green
} else {
    Write-Host "Target option text not found. Check src\app\page.tsx manually." -ForegroundColor Yellow
}
