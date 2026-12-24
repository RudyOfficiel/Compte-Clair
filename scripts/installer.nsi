Unicode True
!include "MUI2.nsh"

!ifndef VERSION
!define VERSION "1.0.0"
!endif
!ifndef OUTFILE
!define OUTFILE "Compte-Clair-Setup.exe"
!endif
!ifndef ROOT
!define ROOT ".."
!endif

!define APP_NAME "Compte Clair"
!define APP_EXE "CompteClair.exe"
!define APP_PUBLISHER "Compte Clair"

Name "${APP_NAME}"
OutFile "${ROOT}/release/${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\Compte Clair"
InstallDirRegKey HKCU "Software\CompteClair" "InstallDir"
RequestExecutionLevel user
BrandingText "${APP_NAME} ${VERSION}"

VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "${APP_NAME}"
VIAddVersionKey "FileDescription" "${APP_NAME} - Votre argent, en toute clarte."
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "${APP_PUBLISHER}"
VIAddVersionKey "LegalCopyright" "© 2026 Compte Clair"

!define MUI_ICON "${ROOT}/build/icon.ico"
!define MUI_UNICON "${ROOT}/build/icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Lancer ${APP_NAME}"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "French"

Section "Compte Clair" SecMain
  SetOutPath "$INSTDIR"
  File /r "${ROOT}/dist-win/Compte-Clair/*"

  WriteRegStr HKCU "Software\CompteClair" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\Compte Clair"
  CreateShortcut "$SMPROGRAMS\Compte Clair\Compte Clair.lnk" "$INSTDIR\${APP_EXE}"
  CreateShortcut "$SMPROGRAMS\Compte Clair\Desinstaller Compte Clair.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Compte Clair.lnk" "$INSTDIR\${APP_EXE}"

  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "DisplayName" "${APP_NAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "Publisher" "${APP_PUBLISHER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "DisplayIcon" "$INSTDIR\${APP_EXE}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Compte Clair.lnk"
  Delete "$SMPROGRAMS\Compte Clair\Compte Clair.lnk"
  Delete "$SMPROGRAMS\Compte Clair\Desinstaller Compte Clair.lnk"
  RMDir "$SMPROGRAMS\Compte Clair"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CompteClair"
  DeleteRegKey HKCU "Software\CompteClair"
SectionEnd
