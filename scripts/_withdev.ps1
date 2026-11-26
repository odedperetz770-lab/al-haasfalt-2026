param([string]$Script)
Start-Process node -ArgumentList "node_modules/astro/bin/astro.mjs","dev","--port","4399","--foreground" -WindowStyle Hidden -RedirectStandardOutput scratch-dev.log -RedirectStandardError scratch-dev.err | Out-Null
$ok=$false; for($i=0;$i -lt 40;$i++){ Start-Sleep 2; try{ if((Invoke-WebRequest http://localhost:4399/ -UseBasicParsing -TimeoutSec 90).StatusCode -eq 200){$ok=$true;break} }catch{} }
if($ok){ node $Script } else { "server failed" }
npx astro dev stop | Out-Null
