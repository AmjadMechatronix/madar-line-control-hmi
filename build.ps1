# Builds the single-file simulation. Reads only src\input (copies of the station exports).
$ErrorActionPreference='Stop'
$here=Split-Path -Parent $MyInvocation.MyCommand.Path;$out=Split-Path -Parent $here
$u=New-Object Text.UTF8Encoding($false);function Read-Utf8($p){[IO.File]::ReadAllText($p,$u)}
$inp="$here\input";$all=Read-Utf8 "$inp\FILL-7P-775-F.map";$rows=New-Object Text.StringBuilder;$raw=New-Object Text.StringBuilder;$seen=@{}
foreach($ln in ($all -split "`r?`n")){if(!$ln){continue};$r=$ln.Split("|");$k=$r[1];if($k -match '^(SKF|GC_Slat|GC_Pin|GC_Guide|E-PET|_UNI|_050_25|_71-fc)'){continue}
 $t=$r[2]
 [void]$rows.Append('["'+$k+'",['+$t+']],');if(!$seen[$k]){$seen[$k]=1;[void]$raw.Append('"'+$k+'":"'+[Convert]::ToBase64String([IO.File]::ReadAllBytes("$inp\bin\$k.bin"))+'",')}}
$t=Read-Utf8 "$inp\label_R16.js";function Cut($s,$a,$from){$i=$s.IndexOf($a,$from);if($i -lt 0){throw "missing $a"};$i+=$a.Length;$e=$s.IndexOf('"',$i);@($s.Substring($i,$e-$i),$e)}
$sc=Cut $t 'let buf=bytes("' 0;$po=Cut $t 'poses=new Float64Array(bytes("' 0;$pr=Cut $t 'buf=bytes("' $sc[1]
$i=$t.IndexOf('const keys=[')+11;$keys=$t.Substring($i,$t.IndexOf(']',$i)-$i+1)
$w=New-Object IO.StreamWriter("$out\MDR-LINE-300_Line_Control_A01.html",$false,$u)
$w.Write((Read-Utf8 "$here\page.html"));$w.Write("<script>/*`n"+(Read-Utf8 "$inp\LICENSE-three.txt")+"*/`n"+(Read-Utf8 "$inp\three.js")+"</script><script>")
$w.Write('window.FIL={rows:['+$rows+'],raw:{'+$raw+'}};window.LBL={keys:'+$keys+',poses:"'+$po[0]+'",scene:"'+$sc[0]+'",press:"'+$pr[0]+'"};');$w.Write((Read-Utf8 "$inp\r15_data.js"));$w.Write((Read-Utf8 "$inp\cad_A01.js"));$w.Write('</script><script>')
$w.Write(((Read-Utf8 "$inp\layout.js") -replace "if\(typeof module[^\r\n]*",''));foreach($f in 'engine.js','view.js','plc.js','plant.js','hmi.js','ui.js'){$w.Write("`n"+(Read-Utf8 "$here\$f"))};$w.Write('</script></body></html>');$w.Close()
(Get-Item "$out\MDR-LINE-300_Line_Control_A01.html").Length
