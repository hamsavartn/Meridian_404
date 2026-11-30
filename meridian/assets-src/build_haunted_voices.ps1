$ErrorActionPreference = 'Continue'
$audioOutDir = 'c:\Users\ASUS\Desktop\Hackathons\Error_404\meridian\public\audio'
$scratchDir = 'C:\Users\ASUS\.gemini\antigravity\brain\18ce5417-441b-4f4c-8665-d3a14fc10db8\scratch'
New-Item -ItemType Directory -Force -Path $audioOutDir | Out-Null

# 1. Master raw score WAV -> OGG (24kHz stereo, gentle stereo acoustic room warmth, safe ceiling)
python 'c:\Users\ASUS\Desktop\Hackathons\Error_404\meridian\assets-src\compose_haunted_audio.py'
$rawScore = Join-Path $audioOutDir 'meridian-nocturne-score.raw.wav'
$finalScore = Join-Path $audioOutDir 'meridian-nocturne-score.ogg'
& ffmpeg -loglevel error -y -i $rawScore -af "highpass=f=32,lowpass=f=5200,aecho=0.88:0.82:55|82:0.22|0.14,volume=0.82" -c:a libvorbis -q:a 5 $finalScore
Remove-Item $rawScore -ErrorAction SilentlyContinue

# 2. Generate 3 localized EN-GB shortwave operator voice transmissions (WinRT Microsoft George)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime] | Out-Null
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$george = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*George*' } | Select-Object -First 1
if ($george) { $synth.Voice = $george }
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]

$fragments = @(
  @{
    id = 'transmission-watch-01'
    ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.91' pitch='-2%'>Station zero-seven night log.<break time='320ms'/> Zero two, seventeen, zero four, U T C.<break time='420ms'/> Breakers are open on racks two and three.<break time='360ms'/> Wait.<break time='220ms'/> The eighteen megahertz dial is still holding warmth.</prosody></speak>"
  },
  @{
    id = 'transmission-watch-02'
    ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.90' pitch='-2%'>I narrowed the five hundred hertz crystal filter across the worn notch.<break time='360ms'/> Look at the waterfall trace.<break time='340ms'/> Something quiet is holding the carrier open from inside the vault.</prosody></speak>"
  },
  @{
    id = 'transmission-watch-03'
    ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.90' pitch='-3%'>Logbook closing before dawn.<break time='380ms'/> Whoever reaches this unindexed lane after shut-down,<break time='300ms'/> do not stay in static.<break time='340ms'/> The road back to home remains open.</prosody></speak>"
  }
)

foreach ($f in $fragments) {
  $stream = $asTaskGeneric.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($synth.SynthesizeSsmlToStreamAsync($f.ssml))).GetAwaiter().GetResult()
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  [void]$asTaskGeneric.MakeGenericMethod([uint32]).Invoke($null, @($reader.LoadAsync($stream.Size))).GetAwaiter().GetResult()
  $bytes = New-Object byte[] $stream.Size
  $reader.ReadBytes($bytes)
  $rawWav = Join-Path $scratchDir "$($f.id).raw.wav"
  [System.IO.File]::WriteAllBytes($rawWav, $bytes)

  $outOgg = Join-Path $audioOutDir "$($f.id).ogg"
  # Shortwave bandpass (310-2900Hz), restrained compression, subtle chamber echo, delicate pink floor
  & ffmpeg -loglevel error -y -i $rawWav `
    -f lavfi -i "anoisesrc=c=pink:r=16000:a=0.014" `
    -filter_complex "[0:a]highpass=f=310,lowpass=f=2900,acompressor=threshold=-16dB:ratio=3:attack=8:release=140,aecho=0.88:0.78:38:0.15,afade=t=in:ss=0:d=0.06[v];[1:a]highpass=f=360,lowpass=f=2400[n];[v][n]amix=inputs=2:duration=first:weights=1 0.25,afade=t=in:ss=0:d=0.05,volume=0.95[out]" `
    -map "[out]" -c:a libvorbis -q:a 5 $outOgg
  Remove-Item $rawWav -ErrorAction SilentlyContinue
}
$synth.Dispose()
Get-ChildItem $audioOutDir | Select-Object Name, Length
