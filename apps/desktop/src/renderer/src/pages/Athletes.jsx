import { Plus, Search, Edit2, Trash2, Users, ScaleIcon, Clock3 } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader, EmptyState, Banner } from '../components/ui/PageHeader';
import { AlertTriangle } from 'lucide-react';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Label, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Table, Thead, Th, Td, Tr } from '../components/ui/Table';

function initials(name) {
  return (name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

const BLANK_FORM = {
  name: '',
  birth_date: '',
  gender: 'male',
  weight_category: '',
  session_id: '',
  team_id: '',
  id_number: '',
  registration_number: '',
  best_total: '',
  coach_name: '',
};

export default function Athletes() {
  const [athletes, setAthletes] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [weightClassFilter, setWeightClassFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(BLANK_FORM);
  const [editingId, setEditingId] = useState(null);
  const [weightClasses, setWeightClasses] = useState({
    male: ['60', '65', '71', '79', '88', '94', '110', '110+'],
    female: ['48', '53', '58', '63', '69', '77', '86', '86+'],
  });

  useEffect(() => {
    fetchAthletes();
    fetchSessions();
    fetchTeams();
    api
      .get('/system/weight-classes')
      .then((res) => setWeightClasses(res.data.data))
      .catch(() => {});
  }, []);

  const fetchAthletes = async () => {
    try {
      setLoading(true);
      const response = await api.get('/athletes');
      setAthletes(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load athletes');
    } finally {
      setLoading(false);
    }
  };

  const fetchSessions = async () => {
    try {
      const response = await api.get('/sessions');
      setSessions(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load sessions');
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await api.get('/teams');
      setTeams(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load teams');
    }
  };

  const resetForm = () => {
    setFormData(BLANK_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) return toast.error('Athlete name is required');
    if (!formData.weight_category) return toast.error('Weight category is required');
    if (!formData.session_id) return toast.error('Please select a session');

    try {
      const submitData = {
        name: formData.name.trim(),
        birth_date: formData.birth_date || null,
        gender: formData.gender,
        weight_category: formData.weight_category,
        session_id: formData.session_id,
        team_id: formData.team_id || null,
        id_number: formData.id_number?.trim() || null,
        registration_number: formData.registration_number?.trim() || null,
        best_total: formData.best_total ? parseFloat(formData.best_total) : null,
        coach_name: formData.coach_name?.trim() || null,
      };

      if (editingId) {
        await api.put(`/athletes/${editingId}`, submitData);
        toast.success('Athlete updated');
      } else {
        await api.post('/athletes', submitData);
        toast.success('Athlete registered successfully!');
      }
      resetForm();
      setShowForm(false);
      fetchAthletes();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(editingId ? `Failed to update athlete: ${errorMsg}` : `Failed to register athlete: ${errorMsg}`);
    }
  };

  const handleEdit = (athlete) => {
    setFormData(athlete);
    setEditingId(athlete.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await api.delete(`/athletes/${id}`);
      toast.success('Athlete deleted');
      fetchAthletes();
    } catch (error) {
      toast.error('Failed to delete athlete');
    }
  };

  const getAvailableWeightClasses = () => {
    const defaults = formData.gender === 'female' ? weightClasses.female : weightClasses.male;

    const selectedSession = sessions.find((s) => s.id === formData.session_id);
    if (!selectedSession) return defaults;
    if (Array.isArray(selectedSession.weight_classes) && selectedSession.weight_classes.length > 0) {
      return [...selectedSession.weight_classes].sort();
    }
    return [selectedSession.weight_category];
  };

  const filteredAthletes = athletes
    .filter((a) => a.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter((a) => genderFilter === 'all' || a.gender === genderFilter)
    .filter((a) => weightClassFilter === 'all' || String(a.weight_category) === weightClassFilter);

  const weightClassOptions = [...new Set(athletes.map((a) => String(a.weight_category)).filter(Boolean))].sort(
    (a, b) => {
      const aNum = parseFloat(a);
      const bNum = parseFloat(b);
      return Number.isNaN(aNum) || Number.isNaN(bNum) ? a.localeCompare(b) : aNum - bNum;
    }
  );

  return (
    <div>
      <PageHeader
        title="Athletes"
        subtitle="Register athletes • body weight is recorded during official weigh-in"
        actions={
          <Button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus size={16} /> Register Athlete
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} label="Total Athletes" value={athletes.length} />
        <StatCard
          icon={ScaleIcon}
          label="Weighed In"
          value={athletes.filter((a) => a.weigh_in_completed_at).length}
          accentClassName="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
        />
        <StatCard
          icon={Clock3}
          label="Pending Weigh-In"
          value={athletes.filter((a) => !a.weigh_in_completed_at).length}
          accentClassName="bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
          <Input
            placeholder="Search athletes…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
          <option value="all">All Categories</option>
          <option value="male">Men</option>
          <option value="female">Women</option>
        </Select>
        <Select value={weightClassFilter} onChange={(e) => setWeightClassFilter(e.target.value)}>
          <option value="all">All Weight Classes</option>
          {weightClassOptions.map((wc) => (
            <option key={wc} value={wc}>
              {wc}kg
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Card className="p-12 text-center text-neutral-500">Loading athletes…</Card>
      ) : filteredAthletes.length === 0 ? (
        <Card>
          <EmptyState title="No athletes found" description="Register athletes to get started" />
        </Card>
      ) : (
        <Card className="p-0">
          <Table>
            <Thead>
              <Th>Athlete</Th>
              <Th>Team</Th>
              <Th>Category</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </Thead>
            <tbody>
              {filteredAthletes.map((athlete) => (
                <Tr key={athlete.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-accent/10 text-accent flex items-center justify-center text-xs font-semibold shrink-0">
                        {initials(athlete.name)}
                      </div>
                      <span className="font-medium text-neutral-900 dark:text-white">{athlete.name}</span>
                    </div>
                  </Td>
                  <Td>
                    {athlete.team ? (
                      <Badge>{athlete.team.name || athlete.team}</Badge>
                    ) : (
                      <span className="text-neutral-400">No Team</span>
                    )}
                  </Td>
                  <Td>
                    <span className="capitalize">{athlete.gender}</span>
                    <span className="text-neutral-400"> · {athlete.weight_category}kg</span>
                  </Td>
                  <Td>
                    {athlete.weigh_in_completed_at ? (
                      <Badge variant="success">Weighed In</Badge>
                    ) : (
                      <Badge variant="warning">Pending Weigh-In</Badge>
                    )}
                  </Td>
                  <Td>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleEdit(athlete)}
                        className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full border border-neutral-200 dark:border-neutral-700"
                      >
                        <Edit2 size={14} className="text-blue-600" />
                      </button>
                      <button
                        onClick={() => handleDelete(athlete.id)}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full border border-neutral-200 dark:border-neutral-700"
                      >
                        <Trash2 size={14} className="text-red-600" />
                      </button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingId ? 'Edit Athlete' : 'Register New Athlete'}
        maxWidth="max-w-2xl"
      >
        {!editingId && sessions.length === 0 && (
          <Banner variant="warning" icon={AlertTriangle}>
            No sessions available. Please create a session first before registering athletes.
          </Banner>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Identity</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="lg:col-span-2">
                <Label>Name with Initials</Label>
                <Input
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Date of Birth</Label>
                <Input
                  type="date"
                  value={formData.birth_date || ''}
                  onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Gender</Label>
                <Select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </Select>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Competition</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <Label>Session</Label>
                <Select
                  required
                  value={formData.session_id}
                  onChange={(e) => setFormData({ ...formData, session_id: e.target.value, weight_category: '' })}
                >
                  <option value="">Select Session</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Weight Class</Label>
                <Select
                  required
                  value={formData.weight_category}
                  onChange={(e) => setFormData({ ...formData, weight_category: e.target.value })}
                >
                  <option value="">Select Weight Class</option>
                  {getAvailableWeightClasses().map((wc) => (
                    <option key={wc} value={wc}>
                      {wc}kg
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Team</Label>
                <Select
                  value={formData.team_id || ''}
                  onChange={(e) => setFormData({ ...formData, team_id: e.target.value || null })}
                >
                  <option value="">No Team</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.country})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Coach Name</Label>
                <Input
                  value={formData.coach_name || ''}
                  onChange={(e) => setFormData({ ...formData, coach_name: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Additional Details</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <Label>ID Number</Label>
              <Input
                value={formData.id_number || ''}
                onChange={(e) => setFormData({ ...formData, id_number: e.target.value })}
              />
            </div>
            <div>
              <Label>Registration Number</Label>
              <Input
                value={formData.registration_number || ''}
                onChange={(e) => setFormData({ ...formData, registration_number: e.target.value })}
              />
            </div>
            <div>
              <Label>Best Total (kg)</Label>
              <Input
                type="number"
                value={formData.best_total || ''}
                onChange={(e) => setFormData({ ...formData, best_total: e.target.value })}
              />
            </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={!editingId && sessions.length === 0} className="flex-1">
              {editingId ? 'Update' : 'Register'} Athlete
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
