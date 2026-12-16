import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

const isAthleteWeighInCompleted = (athlete) =>
  Boolean(
    athlete?.weigh_in_completed_at ||
      (athlete?.body_weight && athlete?.opening_snatch && athlete?.opening_clean_jerk)
  );

export default function WeighIn() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedSession) fetchAthletes();
  }, [selectedSession]);

  const fetchSessions = async () => {
    try {
      const response = await api.get('/sessions');
      setSessions(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load sessions');
    }
  };

  const fetchAthletes = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/sessions/${selectedSession.id}/athletes`);
      if (response.data.success) {
        setAthletes(response.data.athletes || []);
      } else {
        setAthletes([]);
        toast.error('Failed to load athletes');
      }
    } catch (error) {
      toast.error('Failed to load athletes');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteWeighIn = async (athleteId, weighInData) => {
    if (!weighInData.body_weight || weighInData.body_weight <= 0) return toast.error('Please enter a valid body weight');
    if (!weighInData.opening_snatch || weighInData.opening_snatch <= 0) return toast.error('Please enter opening snatch attempt');
    if (!weighInData.opening_clean_jerk || weighInData.opening_clean_jerk <= 0)
      return toast.error('Please enter opening clean & jerk attempt');

    try {
      await api.put(`/athletes/${athleteId}`, {
        ...weighInData,
        session_id: selectedSession.id,
        weigh_in_completed_at: new Date().toISOString(),
      });
      toast.success('Weigh-in completed successfully');
      fetchAthletes();
    } catch (error) {
      toast.error('Failed to complete weigh-in');
    }
  };

  const handleAssignLotNumbers = async () => {
    if (!confirm('Assign random lot numbers to all athletes in this session?')) return;
    try {
      const completedAthletes = athletes.filter(isAthleteWeighInCompleted);
      if (completedAthletes.length === 0) return toast.error('No athletes have completed weigh-in yet');

      const athletesNeedingLots = completedAthletes.filter((a) => !a.lot_number);
      let targetAthletes = athletesNeedingLots;
      if (athletesNeedingLots.length === 0) {
        if (!confirm('All completed athletes already have lot numbers. Reassign for all?')) return;
        targetAthletes = completedAthletes;
      }

      const lotNumbers = targetAthletes.map((_, i) => i + 1);
      for (let i = lotNumbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lotNumbers[i], lotNumbers[j]] = [lotNumbers[j], lotNumbers[i]];
      }

      await Promise.all(
        targetAthletes.map((athlete, index) => api.put(`/athletes/${athlete.id}`, { lot_number: lotNumbers[index] }))
      );
      toast.success(`Lot numbers assigned for ${targetAthletes.length} athlete(s)`);
      fetchAthletes();
    } catch (error) {
      toast.error('Failed to assign lot numbers');
    }
  };

  const handleClearWeighIn = async (athleteId) => {
    if (!confirm('Clear weigh-in data for this athlete?')) return;
    try {
      await api.put(`/athletes/${athleteId}`, {
        body_weight: null,
        opening_snatch: null,
        opening_clean_jerk: null,
        lot_number: null,
        weigh_in_completed_at: null,
      });
      toast.success('Weigh-in cleared');
      fetchAthletes();
    } catch (error) {
      toast.error('Failed to clear weigh-in');
    }
  };

  const filteredAthletes = athletes.filter((a) => a.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const weighedIn = filteredAthletes.filter(isAthleteWeighInCompleted).length;
  const totalAthletes = filteredAthletes.length;
  const progressPercent = totalAthletes > 0 ? (weighedIn / totalAthletes) * 100 : 0;

  const sessionLabel = (session) =>
    `${session.gender === 'male' ? 'Men' : 'Women'} • ${
      session.weight_classes && session.weight_classes.length > 0
        ? session.weight_classes.map((wc) => `${wc}kg`).join(' / ')
        : `${session.weight_category}kg`
    }`;

  return (
    <div>
      <PageHeader
        title="Official Weigh-In"
        subtitle="Record body weight and opening attempt declarations - athletes must make their weight category or will be disqualified"
      />

      {!selectedSession ? (
        <Card className="p-8">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-5">Select Session</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => setSelectedSession(session)}
                className="p-5 border border-neutral-200 dark:border-neutral-700 rounded-xl hover:border-accent hover:bg-accent/5 transition-colors text-left"
              >
                <h3 className="font-semibold text-neutral-900 dark:text-white mb-1">{session.name}</h3>
                <p className="text-sm text-neutral-500">{sessionLabel(session)}</p>
              </button>
            ))}
          </div>
        </Card>
      ) : (
        <div>
          <Card className="mb-4 p-4 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-semibold text-lg text-neutral-900 dark:text-white">{selectedSession.name}</h3>
              <p className="text-sm text-neutral-500">{sessionLabel(selectedSession)}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={handleAssignLotNumbers}>
                Assign Lot Numbers
              </Button>
              <Button variant="secondary" onClick={() => setSelectedSession(null)}>
                Change Session
              </Button>
            </div>
          </Card>

          <Card className="mb-3 p-4">
            <div className="flex items-center justify-between mb-2 gap-3">
              <span className="text-xs font-medium text-neutral-500">Progress</span>
              <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                {weighedIn}/{totalAthletes}
              </span>
            </div>
            <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
              <div className="h-full bg-accent transition-all duration-500" style={{ width: `${progressPercent}%` }} />
            </div>
          </Card>

          <Card className="mb-4 p-4">
            <Input placeholder="Search athletes…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </Card>

          <div className="space-y-3">
            {loading ? (
              <Card className="p-12 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-neutral-200 dark:border-neutral-700 border-t-accent mx-auto" />
              </Card>
            ) : filteredAthletes.length === 0 ? (
              <Card className="p-12 text-center text-neutral-500">No athletes found</Card>
            ) : (
              filteredAthletes.map((athlete, index) => (
                <WeighInRow
                  key={athlete.id}
                  athlete={athlete}
                  listIndex={index}
                  onComplete={handleCompleteWeighIn}
                  onClear={handleClearWeighIn}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const WEIGHT_CATEGORY_LIMITS = {
  male: {
    '60': { min: 0, max: 60 },
    '65': { min: 60.01, max: 65 },
    '71': { min: 65.01, max: 71 },
    '79': { min: 71.01, max: 79 },
    '88': { min: 79.01, max: 88 },
    '94': { min: 88.01, max: 94 },
    '110': { min: 94.01, max: 110 },
    '110+': { min: 110.01, max: Infinity },
  },
  female: {
    '48': { min: 0, max: 48 },
    '53': { min: 48.01, max: 53 },
    '58': { min: 53.01, max: 58 },
    '63': { min: 58.01, max: 63 },
    '69': { min: 63.01, max: 69 },
    '77': { min: 69.01, max: 77 },
    '86': { min: 77.01, max: 86 },
    '86+': { min: 86.01, max: Infinity },
  },
};

function WeighInRow({ athlete, listIndex, onComplete, onClear }) {
  const isCompleted = isAthleteWeighInCompleted(athlete);
  const displayNumber = athlete.lot_number || listIndex + 1;
  const [isEditing, setIsEditing] = useState(!isCompleted);
  const [formData, setFormData] = useState({
    body_weight: athlete.body_weight || '',
    opening_snatch: athlete.opening_snatch || '',
    opening_clean_jerk: athlete.opening_clean_jerk || '',
  });

  const validateWeight = (weight) => {
    if (!weight || !athlete.weight_category) return null;
    const limits = WEIGHT_CATEGORY_LIMITS[athlete.gender]?.[athlete.weight_category];
    if (!limits) return null;

    const bodyWeight = parseFloat(weight);
    if (bodyWeight > limits.max) {
      return {
        valid: false,
        message: `OVERWEIGHT: ${bodyWeight}kg exceeds ${athlete.weight_category}kg category (max ${limits.max}kg). Athlete will be DISQUALIFIED.`,
        type: 'error',
      };
    }
    if (bodyWeight < limits.min) {
      return {
        valid: false,
        message: `UNDERWEIGHT: ${bodyWeight}kg is below ${athlete.weight_category}kg category minimum (${limits.min}kg).`,
        type: 'warning',
      };
    }
    return { valid: true, message: 'Weight within category limits', type: 'success' };
  };

  const weightValidation = formData.body_weight ? validateWeight(formData.body_weight) : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (weightValidation && !weightValidation.valid && weightValidation.type === 'error') {
      if (!confirm(`${weightValidation.message}\n\nAre you sure you want to proceed? This athlete will be disqualified.`)) {
        return;
      }
    }
    onComplete(athlete.id, {
      body_weight: parseFloat(formData.body_weight),
      opening_snatch: parseInt(formData.opening_snatch),
      opening_clean_jerk: parseInt(formData.opening_clean_jerk),
    });
    setIsEditing(false);
  };

  return (
    <Card className={`p-5 ${isCompleted ? 'bg-neutral-50 dark:bg-neutral-900/50' : ''}`}>
      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <h4 className="font-semibold text-neutral-900 dark:text-white">
            #{displayNumber} • {athlete.name}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Body Weight (kg) *
              </label>
              <Input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="70.50"
                value={formData.body_weight}
                onChange={(e) => setFormData({ ...formData, body_weight: e.target.value })}
              />
              {weightValidation && (
                <div
                  className={`mt-1.5 p-1.5 text-xs font-medium rounded-lg ${
                    weightValidation.type === 'error'
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                      : weightValidation.type === 'warning'
                        ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                        : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                  }`}
                >
                  {weightValidation.message}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Opening Snatch (kg) *
              </label>
              <Input
                type="number"
                min="1"
                required
                placeholder="100"
                value={formData.opening_snatch}
                onChange={(e) => setFormData({ ...formData, opening_snatch: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Opening C&J (kg) *
              </label>
              <Input
                type="number"
                min="1"
                required
                placeholder="120"
                value={formData.opening_clean_jerk}
                onChange={(e) => setFormData({ ...formData, opening_clean_jerk: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Complete Weigh-In
            </Button>
            {isCompleted && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            )}
            {isCompleted && (
              <Button type="button" variant="danger" size="sm" onClick={() => onClear(athlete.id)}>
                Clear
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Badge>#{displayNumber}</Badge>
              <h3 className="font-semibold text-neutral-900 dark:text-white">{athlete.name}</h3>
              {isCompleted && <Badge variant="success">COMPLETED</Badge>}
            </div>
            <p className="text-sm text-neutral-500">
              {athlete.weight_category}kg • {athlete.team?.name || 'N/A'}
            </p>
          </div>
          <div className="flex gap-3 text-xs">
            <div className="text-center">
              <div className="font-semibold text-neutral-900 dark:text-white">{athlete.body_weight || '-'}</div>
              <div className="text-neutral-500">BW</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-neutral-900 dark:text-white">{athlete.opening_snatch || '-'}</div>
              <div className="text-neutral-500">Snatch</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-neutral-900 dark:text-white">{athlete.opening_clean_jerk || '-'}</div>
              <div className="text-neutral-500">C&J</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-neutral-900 dark:text-white">{athlete.lot_number || '-'}</div>
              <div className="text-neutral-500">Lot</div>
            </div>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="p-2 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-accent/10"
          >
            <svg className="w-4 h-4 text-neutral-600 dark:text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
        </div>
      )}
    </Card>
  );
}
