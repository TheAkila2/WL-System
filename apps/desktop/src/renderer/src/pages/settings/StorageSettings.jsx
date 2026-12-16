import { useEffect, useState } from 'react';
import { FolderOpen, FolderInput } from 'lucide-react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <span className="text-sm text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="text-sm font-medium text-neutral-900 dark:text-white truncate max-w-md text-right">{value}</span>
    </div>
  );
}

export default function StorageSettings() {
  const [systemInfo, setSystemInfo] = useState(null);
  const [chosenFolder, setChosenFolder] = useState(null);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/system/info').then((res) => setSystemInfo(res.data.data));
  }, []);

  async function handleChooseFolder() {
    setError(null);
    const folder = await window.liftsync?.chooseDataFolder?.();
    if (folder) setChosenFolder(folder);
  }

  async function handleConfirmMove() {
    setMoving(true);
    setError(null);
    const result = await window.liftsync?.moveDataFolder?.(chosenFolder);
    // On success the app relaunches immediately (main process calls
    // app.relaunch()); we only ever get a result back here on failure.
    if (result && !result.ok) {
      setError(result.error || 'Something went wrong moving the data folder.');
      setMoving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Local Storage" subtitle="Everything is stored on this computer only" />
      <Card className="p-6 max-w-2xl">
        <Row label="Data folder" value={systemInfo?.userDataDir || 'Loading...'} />
        <Row label="Database file" value={systemInfo?.dbPath || 'Loading...'} />
        <Row label="Uploads folder" value={systemInfo?.uploadsDir || 'Loading...'} />
        <div className="pt-6 flex gap-3">
          <Button variant="secondary" onClick={() => window.liftsync?.openDataFolder?.()}>
            <FolderOpen size={16} /> Open Data Folder
          </Button>
          <Button variant="secondary" onClick={handleChooseFolder}>
            <FolderInput size={16} /> Change Location
          </Button>
        </div>
      </Card>

      <Modal
        open={!!chosenFolder}
        onClose={() => !moving && setChosenFolder(null)}
        title="Move data folder"
      >
        <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-4">
          This moves your competition database and uploads to:
        </p>
        <p className="text-sm font-mono bg-neutral-100 dark:bg-neutral-800 rounded-lg px-3 py-2 mb-4 break-all">
          {chosenFolder}
        </p>
        <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-4">
          The app will restart automatically once the move is complete. Your current data
          folder is left in place untouched - it isn't deleted.
        </p>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setChosenFolder(null)} disabled={moving}>
            Cancel
          </Button>
          <Button onClick={handleConfirmMove} disabled={moving}>
            {moving ? 'Moving…' : 'Move and Restart'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
