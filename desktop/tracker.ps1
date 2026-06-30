param (
    [int]$IdleThresholdSecs = 180
)

$source = @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public class Win32 {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [StructLayout(LayoutKind.Sequential)]
    public struct LASTINPUTINFO {
        public uint cbSize;
        public uint dwTime;
    }

    [DllImport("user32.dll")]
    public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    [DllImport("kernel32.dll")]
    public static extern uint GetTickCount();
}
"@

Add-Type -TypeDefinition $source -ErrorAction SilentlyContinue

$lastHwnd = [IntPtr]::Zero
$wasIdle = $false
$idleThresholdMs = $IdleThresholdSecs * 1000

# Clear old debug log
Remove-Item -Path "c:\Users\Takuma\Desktop\LazyMind AI\desktop\powershell_debug.log" -ErrorAction SilentlyContinue

while ($true) {
    # 1. Fetch system idle time
    $lii = New-Object Win32+LASTINPUTINFO
    $lii.cbSize = [System.Runtime.InteropServices.Marshal]::SizeOf($lii)
    $isIdle = $false

    $getLastInputSuccess = [Win32]::GetLastInputInfo([ref]$lii)
    $tickCount = [Win32]::GetTickCount()
    $idleMs = 0
    if ($getLastInputSuccess) {
        $idleMs = $tickCount - $lii.dwTime
        if ($idleMs -ge $idleThresholdMs) {
            $isIdle = $true
        }
    }

    $hwnd = [Win32]::GetForegroundWindow()
    
    # Write debug state
    $debugMsg = "[$(Get-Date -Format 'HH:mm:ss')] hwnd=$hwnd lastHwnd=$lastHwnd isIdle=$isIdle (idleMs=$idleMs, success=$getLastInputSuccess) wasIdle=$wasIdle"
    Add-Content -Path "c:\Users\Takuma\Desktop\LazyMind AI\desktop\powershell_debug.log" -Value $debugMsg

    # 2. State transition evaluation
    if ($isIdle) {
        if (-not $wasIdle) {
            $wasIdle = $true
            # Emit idle state change once
            $obj = @{
                appName = "Idle"
                windowTitle = "User is Idle"
                isIdle = $true
                timestamp = (Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz")
            }
            [Console]::Out.WriteLine((ConvertTo-Json $obj -Compress))
            [Console]::Out.Flush()
        }
    } else {
        if ($wasIdle) {
            $wasIdle = $false
            # Force trigger a window update when user returns
            $lastHwnd = [IntPtr]::Zero
        }

        # 3. Standard active window tracking
        if ($hwnd -ne $lastHwnd) {
            $lastHwnd = $hwnd
            if ($hwnd -eq [IntPtr]::Zero) {
                $obj = @{
                    appName = "Idle"
                    windowTitle = "No Active Window"
                    isIdle = $false
                    timestamp = (Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz")
                }
                [Console]::Out.WriteLine((ConvertTo-Json $obj -Compress))
                [Console]::Out.Flush()
            } else {
                $title = New-Object System.Text.StringBuilder 256
                $null = [Win32]::GetWindowText($hwnd, $title, 256)
                
                $processId = 0
                $null = [Win32]::GetWindowThreadProcessId($hwnd, [ref]$processId)
                
                try {
                    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
                    if ($process) {
                        $appName = $process.ProcessName
                        $windowTitle = $title.ToString()
                        $obj = @{
                            appName = $appName
                            windowTitle = $windowTitle
                            isIdle = $false
                            timestamp = (Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz")
                        }
                        [Console]::Out.WriteLine((ConvertTo-Json $obj -Compress))
                        [Console]::Out.Flush()
                    }
                } catch {
                    $obj = @{
                        appName = "System"
                        windowTitle = $title.ToString()
                        isIdle = $false
                        timestamp = (Get-Date -Format "yyyy-MM-ddTHH:mm:sszzz")
                    }
                    [Console]::Out.WriteLine((ConvertTo-Json $obj -Compress))
                    [Console]::Out.Flush()
                }
            }
        }
    }

    Start-Sleep -Milliseconds 500
}
