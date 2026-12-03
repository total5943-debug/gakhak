$ErrorActionPreference = 'Stop'
function Encode([string]$value) { [Net.WebUtility]::HtmlEncode($value) }
$rows = @(Import-Csv -LiteralPath (Join-Path $PSScriptRoot 'questions.csv') -Encoding UTF8)
if (!$rows.Count) { throw 'CSV is empty' }
foreach ($column in @('id','group','topic','level','question','option1','option2','option3','answer','explanation')) {
 if ($column -notin $rows[0].PSObject.Properties.Name) { throw "Missing column: $column" }
}
$ids = @{}
foreach ($q in $rows) {
 if (!$q.id -or $ids.ContainsKey($q.id)) { throw "Missing or duplicate ID: $($q.id)" }
 $ids[$q.id] = $true
 if ($q.group -notin @('home','solar','venus')) {throw "Invalid group: $($q.id)"}
 foreach ($column in @('topic','level','question','explanation')) {if ([string]::IsNullOrWhiteSpace($q.$column)) {throw "Missing $column : $($q.id)"}}
 if ($true) {
  $limit = if ($q.option3) {3} else {2}
  if (!$q.option1 -or !$q.option2 -or $q.answer -notmatch '^[1-3]$' -or [int]$q.answer -gt $limit) {throw "Invalid options or answer: $($q.id)"}
 }
}
$paths = @{home=(Join-Path $PSScriptRoot 'index.html');solar=(Join-Path $PSScriptRoot 'solar-system.html')}
$pages = @{home=[IO.File]::ReadAllText($paths.home);solar=[IO.File]::ReadAllText($paths.solar)}
foreach ($group in @('home','solar','venus')) {
 $selected = @($rows | Where-Object {$_.group -eq $group})
 if (!$selected.Count) {throw "No questions: $group"}
 $blocks = foreach ($q in $selected) {
  $meta = '<div class="quiz-meta"><span>' + (Encode $q.topic) + '</span><span class="badge">' + (Encode $q.level) + '</span></div><h3>' + (Encode $q.question) + '</h3>'
  if ($true) {
   $options = foreach ($option in @($q.option1,$q.option2,$q.option3)) {if ($option) {'<button type="button">' + (Encode $option) + '</button>'}}
   '<article class="quiz" data-answer="' + ([int]$q.answer-1) + '" data-explanation="' + (Encode $q.explanation) + '" data-wrong1="' + (Encode $q.wrong1) + '" data-wrong2="' + (Encode $q.wrong2) + '" data-wrong3="' + (Encode $q.wrong3) + '">' + $meta + '<div class="answers">' + ($options -join '') + '</div><p class="feedback" aria-live="polite"></p></article>'
  } else {
   '<article class="quiz">' + $meta + '<details class="solar-answer"><summary>&#51221;&#45813;&#44284; &#54644;&#49444; &#48372;&#44592;</summary><p>' + (Encode $q.explanation) + '</p></details></article>'
  }
 }
 $key = if ($group -eq 'home') {'home'} else {'solar'}
 $match = [regex]::Match($pages[$key], '(?s)<!-- QUESTIONS:' + $group + ':START -->.*?<!-- QUESTIONS:' + $group + ':END -->')
 if (!$match.Success) {throw "Missing HTML marker: $group"}
 $replacement = "<!-- QUESTIONS:${group}:START -->`n" + ($blocks -join "`n") + "`n<!-- QUESTIONS:${group}:END -->"
 $pages[$key] = $pages[$key].Remove($match.Index,$match.Length).Insert($match.Index,$replacement)
}
$count = @($rows | Where-Object {$_.group -eq 'home'}).Count
$pages.home = [regex]::Replace($pages.home,'aria-valuemax="\d+"','aria-valuemax="' + $count + '"')
$pages.home = [regex]::Replace($pages.home,'(id="progress-text">)0 / \d+','${1}0 / ' + $count)
foreach ($key in @('home','solar')) {[IO.File]::WriteAllText($paths[$key],$pages[$key],[Text.UTF8Encoding]::new($false))}
Write-Host ('Updated ' + $rows.Count + ' questions. Refresh Chrome.')