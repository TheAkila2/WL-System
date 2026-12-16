import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Label } from '../components/ui/Input';

const ATHLETE_FIELD_LABELS = {
  birth_date: 'Date of Birth',
  team_id: 'Team',
  id_number: 'ID Number',
  registration_number: 'Registration Number',
  best_total: 'Best Total',
  coach_name: 'Coach Name',
};

const TEAM_FIELD_LABELS = {
  manager_name: 'Manager Name',
  manager_phone: 'Manager Phone',
  age_category: 'Age Category',
};

function FieldToggleCard({ title, description, labels, fields, onToggle }) {
  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-neutral-900 dark:text-white mb-1">{title}</h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">{description}</p>
      <div className="space-y-1">
        {Object.entries(labels).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between py-2.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0 cursor-pointer"
          >
            <span className="text-sm text-neutral-800 dark:text-neutral-200">{label}</span>
            <input
              type="checkbox"
              checked={fields[key] !== false}
              onChange={(e) => onToggle(key, e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-accent focus:ring-accent"
            />
          </label>
        ))}
      </div>
    </Card>
  );
}

export default function CompetitionSettings() {
  const [male, setMale] = useState('');
  const [female, setFemale] = useState('');
  const [athleteFields, setAthleteFields] = useState({});
  const [teamFields, setTeamFields] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/system/weight-classes'), api.get('/system/field-visibility')])
      .then(([wc, fv]) => {
        setMale((wc.data.data.male || []).join(', '));
        setFemale((wc.data.data.female || []).join(', '));
        setAthleteFields(fv.data.data.athlete || {});
        setTeamFields(fv.data.data.team || {});
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveWeightClasses = async () => {
    setSaving(true);
    try {
      await api.put('/system/weight-classes', {
        male: male.split(',').map((s) => s.trim()).filter(Boolean),
        female: female.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Weight classes updated');
    } catch (error) {
      toast.error('Failed to save weight classes');
    } finally {
      setSaving(false);
    }
  };

  const toggleAthleteField = async (key, value) => {
    const next = { ...athleteFields, [key]: value };
    setAthleteFields(next);
    try {
      await api.put('/system/field-visibility', { athlete: { [key]: value } });
    } catch (error) {
      toast.error('Failed to save');
    }
  };

  const toggleTeamField = async (key, value) => {
    const next = { ...teamFields, [key]: value };
    setTeamFields(next);
    try {
      await api.put('/system/field-visibility', { team: { [key]: value } });
    } catch (error) {
      toast.error('Failed to save');
    }
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Competition Settings" subtitle="Weight classes and form fields for this competition" />
        <Card className="p-12 text-center text-neutral-500">Loading...</Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Competition Settings" subtitle="Weight classes and form fields for this competition" />

      <Card className="p-6 mb-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-white mb-1">Weight Classes</h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
          Used across Sessions and Athletes forms. Comma-separated, in order.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Men</Label>
            <Input value={male} onChange={(e) => setMale(e.target.value)} />
          </div>
          <div>
            <Label>Women</Label>
            <Input value={female} onChange={(e) => setFemale(e.target.value)} />
          </div>
        </div>
        <div className="pt-4">
          <Button onClick={handleSaveWeightClasses} disabled={saving}>
            {saving ? 'Saving...' : 'Save Weight Classes'}
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FieldToggleCard
          title="Athlete Form Fields"
          description="Hide fields your federation doesn't track."
          labels={ATHLETE_FIELD_LABELS}
          fields={athleteFields}
          onToggle={toggleAthleteField}
        />
        <FieldToggleCard
          title="Team Form Fields"
          description="Hide fields your federation doesn't track."
          labels={TEAM_FIELD_LABELS}
          fields={teamFields}
          onToggle={toggleTeamField}
        />
      </div>
    </div>
  );
}
