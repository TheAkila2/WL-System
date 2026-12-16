import { Plus, Calendar, Search, Edit2, Trash2, Activity, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader, EmptyState, Banner } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Label, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

const BLANK_FORM = {
  name: '',
  weight_category: '',
  gender: 'male',
  status: 'scheduled',
  current_lift: 'snatch',
  weight_classes: [],
};

export default function Sessions() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [competition, setCompetition] = useState(null);
  const [competitionLoading, setCompetitionLoading] = useState(true);
  const [formData, setFormData] = useState(BLANK_FORM);
  const [editingId, setEditingId] = useState(null);
  const [weightClasses, setWeightClasses] = useState({
    male: ['60', '65', '71', '79', '88', '94', '110', '110+'],
    female: ['48', '53', '58', '63', '69', '77', '86', '86+'],
  });

  useEffect(() => {
    fetchCompetition();
    fetchSessions();
    api
      .get('/system/weight-classes')
      .then((res) => setWeightClasses(res.data.data))
      .catch(() => {});
  }, []);

  const fetchCompetition = async () => {
    try {
      setCompetitionLoading(true);
      const response = await api.get('/competitions/current');
      setCompetition(response.data.data);
    } catch (error) {
      setCompetition(null);
    } finally {
      setCompetitionLoading(false);
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/sessions');
      setSessions(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(BLANK_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.weight_classes || formData.weight_classes.length === 0) {
      toast.error('Please select at least one weight class');
      return;
    }

    try {
      setSubmitting(true);
      const dataToSubmit = {
        name: formData.name,
        weight_category: formData.weight_classes[0],
        gender: formData.gender,
        status: formData.status,
        current_lift: editingId ? formData.current_lift : 'snatch',
        weight_classes: formData.weight_classes,
      };

      if (editingId) {
        await api.put(`/sessions/${editingId}`, dataToSubmit);
        toast.success('Session updated');
      } else {
        const response = await api.post('/sessions', dataToSubmit);
        const data = response.data?.data;
        if (data?.auto_assigned_count > 0) {
          toast.success(`Session created! ${data.auto_assigned_count} athlete(s) auto-assigned`, { duration: 5000 });
        } else {
          toast.success(`Session created with ${dataToSubmit.weight_classes.length} weight class(es)`);
        }
      }
      resetForm();
      setShowForm(false);
      fetchSessions();
    } catch (error) {
      const errorMsg = error.response?.data?.error?.message || error.response?.data?.message || error.message;
      toast.error(errorMsg || (editingId ? 'Failed to update session' : 'Failed to create session'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (session) => {
    setFormData({
      name: session.name,
      weight_category: session.weight_category,
      gender: session.gender,
      status: session.status,
      current_lift: session.current_lift,
      weight_classes:
        session.weight_classes && session.weight_classes.length > 0
          ? session.weight_classes
          : [session.weight_category],
    });
    setEditingId(session.id);
    setShowForm(true);
  };

  const getWeightClasses = () => (formData.gender === 'female' ? weightClasses.female : weightClasses.male);

  const handleWeightClassToggle = (weightClass) => {
    setFormData((prev) => ({
      ...prev,
      weight_classes: prev.weight_classes.includes(weightClass)
        ? prev.weight_classes.filter((w) => w !== weightClass)
        : [...prev.weight_classes, weightClass],
    }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await api.delete(`/sessions/${id}`);
      toast.success('Session deleted');
      fetchSessions();
    } catch (error) {
      toast.error('Failed to delete session');
    }
  };

  const filteredSessions = sessions
    .filter((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter((s) => statusFilter === 'all' || s.status === statusFilter);

  const statusBadgeVariant = (status) =>
    status === 'in-progress' ? 'success' : status === 'completed' ? 'default' : 'accent';

  return (
    <div>
      {!competitionLoading && !competition && (
        <Banner
          variant="warning"
          icon={AlertCircle}
          title="No Competition Found"
          actions={
            <Button size="sm" onClick={() => navigate('/competition')}>
              Create Competition
            </Button>
          }
        >
          You need to create a competition first before creating sessions.
        </Banner>
      )}

      <PageHeader
        title="Sessions"
        subtitle="Manage competition sessions (each includes Snatch & Clean & Jerk)"
        actions={
          <Button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus size={16} /> New Session
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
          <Input
            placeholder="Search sessions…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Status</option>
          <option value="scheduled">Scheduled</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </Select>
      </div>

      {loading ? (
        <Card className="p-12 text-center text-neutral-500">Loading sessions…</Card>
      ) : filteredSessions.length === 0 ? (
        <Card>
          <EmptyState icon={Calendar} title="No sessions found" description="Create sessions to get started" />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((session) => (
            <Card key={session.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{session.name}</h3>
                    <Badge variant={statusBadgeVariant(session.status)}>
                      {session.status.replace('-', ' ').toUpperCase()}
                    </Badge>
                    {session.status === 'in-progress' && (
                      <span className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                        <Activity size={13} /> LIVE
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-neutral-500">Weight Classes:</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {session.weight_classes && session.weight_classes.length > 0 ? (
                          session.weight_classes.map((wc) => (
                            <Badge key={wc} variant="accent">
                              {wc}kg
                            </Badge>
                          ))
                        ) : (
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            {session.weight_category}kg
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-neutral-500">Gender:</span>
                      <span className="font-medium ml-2 capitalize text-neutral-800 dark:text-neutral-200">
                        {session.gender}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500">Current Lift:</span>
                      <span className="font-medium ml-2 capitalize text-neutral-800 dark:text-neutral-200">
                        {session.current_lift ? session.current_lift.replace('_', ' ') : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500">Lifts:</span>
                      <span className="font-medium ml-2 text-green-600">Snatch + C&J</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleEdit(session)}
                    className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full border border-neutral-200 dark:border-neutral-700"
                  >
                    <Edit2 size={16} className="text-blue-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(session.id)}
                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full border border-neutral-200 dark:border-neutral-700"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingId ? 'Edit Session' : 'Create New Session'}
        maxWidth="max-w-2xl"
      >
        <p className="text-sm text-neutral-500 mb-4">Each session automatically includes both Snatch and Clean & Jerk lifts.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Input
              placeholder="Session Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <Select value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
            <Select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
              <option value="scheduled">Scheduled</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </Select>
            {editingId && (
              <Select
                value={formData.current_lift}
                onChange={(e) => setFormData({ ...formData, current_lift: e.target.value })}
              >
                <option value="snatch">Currently: Snatch</option>
                <option value="clean_and_jerk">Currently: Clean & Jerk</option>
              </Select>
            )}
          </div>

          <div>
            <Label>Weight Classes for This Session</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700">
              {getWeightClasses().map((weightClass) => (
                <label
                  key={weightClass}
                  className="flex items-center gap-2 cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700/50 p-1.5 rounded-lg"
                >
                  <input
                    type="checkbox"
                    checked={formData.weight_classes.includes(weightClass)}
                    onChange={() => handleWeightClassToggle(weightClass)}
                    className="w-4 h-4 rounded border-neutral-300 text-accent focus:ring-accent"
                  />
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{weightClass}kg</span>
                </label>
              ))}
            </div>
            {formData.weight_classes.length > 0 && (
              <p className="mt-2 text-xs text-neutral-500">
                Selected: <span className="font-medium text-accent">{formData.weight_classes.join(', ')}kg</span>
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting ? 'Saving…' : editingId ? 'Update Session' : 'Create Session'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
