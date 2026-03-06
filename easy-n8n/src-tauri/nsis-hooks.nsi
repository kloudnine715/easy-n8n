!macro NSIS_HOOK_PREINSTALL
  nsExec::Exec 'taskkill /F /IM server.exe /T'
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::Exec 'taskkill /F /IM server.exe /T'
!macroend
