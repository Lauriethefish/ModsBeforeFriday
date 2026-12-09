import { Adb, decodeUtf8 } from '@yume-chan/adb';
import { uninstallBeatSaber } from '../DeviceModder';
import { Children, ReactNode, useEffect, useRef, useState } from 'react';
import { fixPlayerData, patchApp, quickFix } from '../Agent';
import { toast } from 'react-toastify';
import { PermissionsMenu } from './PermissionsMenu';
import '../css/OptionsMenu.css'
import { Collapsible } from './Collapsible';
import { ModStatus } from '../Messages';
import { AndroidManifest } from '../AndroidManifest';
import { useSetError, wrapOperation } from '../SyncStore';
import { Log } from '../Logging';
import { confirm } from './Modal';
import { SplashScreenSelector } from './SplashScreenSelector';
import { useDeviceStore } from '../DeviceStore';
import { gameId } from '../game_info';

interface OptionsMenuProps {
    setModStatus: (status: ModStatus) => void,
    quit: (err: unknown | null) => void
    modStatus: ModStatus
    visible?: boolean
}
    
export function OptionsMenu({ quit, modStatus, setModStatus, visible }: OptionsMenuProps) {
    return <div className={`container mainContainer ${visible ? '' : 'hidden'}`} id="toolsContainer">
        <Collapsible title="Mod tools" defaultOpen>
            <ModTools modStatus={modStatus} setModStatus={setModStatus} quit={() => quit(null)} />
        </Collapsible>
        <Collapsible title="ADB log" defaultOpen>
            <AdbLogger />
        </Collapsible>
        <Collapsible title="Change Permissions/Repatch">
            <RepatchMenu quit={quit} modStatus={modStatus}/>
        </Collapsible>
    </div>
}

function ModToolButton({ onClick, text, description }: { onClick: () => void, text: string, description: string }) {
    return <div>
      <div>
        <button onClick={onClick}>{text}</button>
      </div>
      <span>{description}</span>
    </div>
}

// Basic tools to do with managing the install, including a fix for a previously introduced bug.
function ModTools({ quit, modStatus, setModStatus }: {
    quit: () => void,
    modStatus: ModStatus,
    setModStatus: (status: ModStatus) => void}) {
    const { device } = useDeviceStore((store) => ({ device: store.device }));

    return (
      <div id="modTools">
        <ModToolButton
          text="Kill Beat Saber"
          description="Immediately closes the game."
          onClick={async () => {
            if (!device) return;

            const setError = useSetError("Failed to kill Beat Saber process");
            try {
                await device.subprocess.noneProtocol.spawnWait(`am force-stop ${gameId}`);
                toast.success("Successfully killed Beat Saber");
            }   catch(e) {
                setError(e);
            }
          }}
        />
        <ModToolButton
          text="Restart Beat Saber"
          description="Immediately closes and restarts the game."
          onClick={async () => {
            if (!device) return;

            const setError = useSetError("Failed to kill Beat Saber process");
            try {
              await device.subprocess.noneProtocol.spawnWait(`sh -c 'am force-stop ${gameId}; monkey -p ${gameId} -c android.intent.category.LAUNCHER 1'`);
              toast.success("Successfully restarted Beat Saber");
            } catch (e) {
              setError(e);
            }
          }}
        />
        <ModToolButton
          text="Reinstall only core mods"
          description="Deletes all installed mods, then installs only the core mods."
          onClick={async () => {
            if (!device) return;
            if (
                !(await confirm(
                    "Reinstall only core mods?",
                    <>
                        <p>This will delete all installed mods, then install only the core mods. You will need to reinstall any non-core mods you want to use.</p>
                        <p>Are you sure you want to continue?</p>
                    </>
                ))
            ) {
                return;
            }
            if (useDeviceStore.getState().device !== device) return;

            await wrapOperation(
              "Reinstalling only core mods",
              "Failed to reinstall only core mods",
              async () => {
                setModStatus(await quickFix(device, modStatus, true));
                toast.success("All non-core mods removed!");
              }
            );
          }}
        />
        <ModToolButton
          text="Uninstall Beat Saber"
          description="Uninstalls the game: this will remove all mods and quit MBF."
          onClick={async () => {
            if (!device) return;
            if (
                !(await confirm(
                    "Uninstall Beat Saber?",
                    <>
                        <p>This will uninstall Beat Saber, remove all mods, and quit MBF. You will need to reinstall the game from the Meta store.</p>
                        <p>Are you sure you want to continue?</p>
                    </>
                ))
            ) {
                return;
            }
            if (useDeviceStore.getState().device !== device) return;

            const setError = useSetError("Failed to uninstall Beat Saber");
            try {
              await uninstallBeatSaber(device);
              quit();
            } catch (e) {
              setError(e);
            }
          }}
        />
        <ModToolButton
          text="Fix Player Data"
          description="Fixes an issue with player data permissions."
          onClick={async () => {
            if (!device) return;
            const setError = useSetError("Failed to fix player data");
            try {
              if (await fixPlayerData(device)) {
                toast.success("Successfully fixed player data issues");
              } else {
                toast.error("No player data file found to fix");
              }
            } catch (e) {
              setError(e);
            }
          }}
        />
      </div>
    );
}

function RepatchMenu({ modStatus, quit }: {
    modStatus: ModStatus,
    quit: (err: unknown) => void
}
) {
    const { device, androidSdkVersion } = useDeviceStore((store) => ({
        device: store.device,
        androidSdkVersion: store.androidSdkVersion
    }));

    let manifest = useRef(new AndroidManifest(modStatus.app_info!.manifest_xml));
    useEffect(() => {
        manifest.current.applyPatchingManifestMod(device?.banner.model, androidSdkVersion);
    }, [device, androidSdkVersion]);
    const [splashScreen, setSplashScreen] = useState(null as File | null);

    return <>
        <p>Certain mods require particular Android permissions to be enabled in order to work. 
            To change the permisions, you will need to re-patch your game, which can be done automatically with the button below.</p>
        <PermissionsMenu manifest={manifest.current} />
        <br/>
        <button onClick={async () => {
            if (!device) return;

            await wrapOperation("Repatching Beat Saber", "Failed to repatch", async () => {
                // TODO: Right now we do not set the mod status back to the DeviceModder state for it.
                // This is fine at the moment since repatching does not update this state in any important way,
                // but would be a problem if repatching did update it!
                await patchApp(device, modStatus, null, manifest.current.toString(), true, false, false, splashScreen);
                toast.success("Successfully repatched");
            })
        }}>Repatch game</button>

        <SplashScreenSelector selected={splashScreen}
            onSelected={nowSelected => setSplashScreen(nowSelected)} />
    </>
}

// Starts recording log messages from `adb logcat`. The promise returned will not complete until `getCancelled` returns a `true` value.
// Returns a blob containing the logcat messages recorded.
async function logcatToBlob(device: Adb, getCancelled: () => boolean): Promise<Blob> {
    Log.debug("Starting `logcat` process");

    // First clear the logcat buffer - we only want logs from events happening after the "start logcat" button is pressed.
    await device.subprocess.noneProtocol.spawnWait("logcat -c");
    
    const process = await device.subprocess.noneProtocol.spawn("logcat");
    let killed = false;

    Log.debug("Generating logs");
    const stdout = process.output.getReader();
    const logs = [];

    while(true) {
        const bytesRead = (await stdout.read()).value;
        if(bytesRead != null) {
            logs.push(decodeUtf8(bytesRead));
        }   else    {
            break;
        }

        // NB: It is vital that, after we kill logcat, we read any messages that have not yet been read
        // before returning. Otherwise, the unread messages cause the ADB implementation to hang on all future requests!
        if(getCancelled() && !killed) {
            Log.debug("Killing `logcat` process");
            await process.kill();
            killed = true;
        }
    }

    Log.debug("Providing blob of logs");
    return new Blob(logs, { type: 'text/plain' })
}

function AdbLogger() {
    const [logging, setLogging] = useState(false);
    const [logFile, setLogFile] = useState(null as Blob | null);
    const [waitingForLog, setWaitingForLog] = useState(false);
    const { device } = useDeviceStore((store)=> ({device: store.device}));

    useEffect(() => {
        if(!logging || !device) {
            return () => {};
        }

        // Begin gathering logs, making sure to remove the previous log file/blob
        setWaitingForLog(false);
        setLogFile(null);
        let cancelled = false;
        logcatToBlob(device, () => cancelled)
            .then(log => {
                setLogFile(log);
                setWaitingForLog(false);
            })
            .catch(e => Log.error("Failed to get ADB log " + e));
        
        // When the value of `logging` changes to false, use the cleanup function to tell the `log` function to stop getting logs as soon as it can.
        return () => {
            cancelled = true;
            setWaitingForLog(true);
        };
    }, [logging]);

    return <>
        <p>This feature allows you to get a log of what's going on inside your Quest, useful for modders to fix bugs with their mods.</p>
        <p>Click the button below, <span className="warning">and keep your headset plugged in.</span> Open the game and do whatever it is that was causing you issues, then click the button again.</p>

        <p className="warning"></p>
        {!logging ? 
            <button onClick={async () => setLogging(true)}>Start Logging</button> : 
            <button onClick={() => setLogging(false)}>Stop Logging</button>}
            <br/>

        {waitingForLog && <p>Please wait while the log file generates . . .</p>}
        {logFile !== null && <a href={URL.createObjectURL(logFile)} download={"logcat.log"}><button>Download Log</button></a>}
    </>
}
