Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
appUrl = "http://127.0.0.1:3456"

' Check if local server is already listening on port 3456
Function IsServerUp()
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.SetTimeouts 400, 400, 400, 400
  http.Open "GET", appUrl, False
  http.Send
  If Err.Number = 0 And http.Status = 200 Then
    IsServerUp = True
  Else
    IsServerUp = False
  End If
  On Error GoTo 0
End Function

If Not IsServerUp() Then
  shell.Run "node """ & appDir & "\server.js""", 0, False
  WScript.Sleep 900
End If

' Prefer Edge or Chrome in native standalone --app window mode
edgePaths = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%LocalAppData%\Google\Chrome\Application\chrome.exe") _
)

launched = False
For Each browserPath In edgePaths
  If fso.FileExists(browserPath) Then
    shell.Run """" & browserPath & """ --app=" & appUrl & " --window-size=1200,820", 1, False
    launched = True
    Exit For
  End If
Next

If Not launched Then
  shell.Run appUrl, 1, False
End If
