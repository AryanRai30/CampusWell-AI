import React, { useEffect, useState } from 'react';
import { ArrowRight, GraduationCap, HeartHandshake, UserPlus } from 'lucide-react';
import { DEMO_COUNSELOR, DEMO_STUDENT } from '../../data/demoData';
import { StudentProfile, UserRole } from '../../types/wellbeing';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export interface StudentRegistrationPayload {
  name: string;
  email: string;
  department: string;
  year: string;
}

interface DemoLoginModalProps {
  open: boolean;
  onClose: () => void;
  activeStudent: StudentProfile;
  onSignIn: (role: UserRole, useDemoStudent?: boolean) => void;
  onRegisterStudent: (payload: StudentRegistrationPayload) => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Biomedical Sciences',
  'Mechanical Engineering',
  'Psychology',
  'Economics',
  'Nursing & Health',
  'Architecture',
  'Arts & Humanities',
  'Business Administration',
  'Data Science',
];

const ACADEMIC_YEARS = [
  'Freshman (Year 1)',
  'Sophomore (Year 2)',
  'Junior (Year 3)',
  'Senior (Year 4)',
  'Graduate Student',
];

export const DemoLoginModal: React.FC<DemoLoginModalProps> = ({
  open,
  onClose,
  activeStudent,
  onSignIn,
  onRegisterStudent,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'register'>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [email, setEmail] = useState(activeStudent.email ?? 'maya.lin@campus.edu');
  const [error, setError] = useState('');

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState('Computer Science');
  const [regYear, setRegYear] = useState('Junior (Year 3)');

  useEffect(() => {
    if (open) {
      setError('');
      setEmail(
        selectedRole === 'student'
          ? activeStudent.email ?? 'maya.lin@campus.edu'
          : 'h.brooks@campus.edu'
      );
    }
  }, [open, selectedRole, activeStudent.email]);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setEmail(
      role === 'student'
        ? activeStudent.email ?? 'maya.lin@campus.edu'
        : 'h.brooks@campus.edu'
    );
    setError('');
  };

  const handleSignInSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid university email address.');
      return;
    }
    setError('');
    const useDemo = selectedRole === 'student' && trimmedEmail.toLowerCase() === 'maya.lin@campus.edu';
    onSignIn(selectedRole, useDemo);
    onClose();
  };

  const handleRegisterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = regName.trim();
    const trimmedEmail = regEmail.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Please enter a valid university email address.');
      return;
    }
    setError('');
    onRegisterStudent({
      name: trimmedName,
      email: trimmedEmail,
      department: regDepartment,
      year: regYear,
    });
    setRegName('');
    setRegEmail('');
    setAuthTab('signin');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="CampusWell AI Access"
      subtitle="Sign in with a fictional demo account or register a local student profile for this browser session."
    >
      <div className="space-y-5">
        {/* Mode Switcher: Sign In vs Register Student */}
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Account access mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'signin'}
            onClick={() => {
              setAuthTab('signin');
              setError('');
            }}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              authTab === 'signin'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'register'}
            onClick={() => {
              setAuthTab('register');
              setError('');
            }}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 ${
              authTab === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
            <span>Register Student</span>
          </button>
        </div>

        {authTab === 'signin' ? (
          <form onSubmit={handleSignInSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">
                Select Workspace Role
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleRoleChange('student')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedRole === 'student'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
                  <span>Student View</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('counselor')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedRole === 'counselor'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>Counselor View</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {selectedRole === 'student' ? activeStudent.name : DEMO_COUNSELOR.name}
                </p>
                <span className="text-[11px] font-medium text-teal-700">
                  {selectedRole === 'student'
                    ? activeStudent.isDemoProfile
                      ? 'Fictional Demo Student'
                      : 'Registered Student'
                    : 'Fictional Demo Counselor'}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {selectedRole === 'student'
                  ? `${activeStudent.department} · ${activeStudent.year} · ID ${activeStudent.id}`
                  : `${DEMO_COUNSELOR.title} · ${DEMO_COUNSELOR.office}`}
              </p>
            </div>

            <div>
              <label htmlFor="demo-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                id="demo-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
                placeholder="name@campus.edu"
              />
              {selectedRole === 'student' && !activeStudent.isDemoProfile && (
                <button
                  type="button"
                  onClick={() => setEmail(DEMO_STUDENT.email ?? 'maya.lin@campus.edu')}
                  className="mt-1.5 text-xs font-medium text-[#0369A1] hover:text-[#075985] cursor-pointer"
                >
                  Use fictional demo student ({DEMO_STUDENT.email})
                </button>
              )}
              {error && <p className="text-xs text-red-700 mt-1.5">{error}</p>}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant={selectedRole === 'student' ? 'primary' : 'teal'}>
                <span>Enter {selectedRole === 'student' ? 'Student' : 'Counselor'} Workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Create a local student profile for this prototype session. Your profile and check-ins
              are saved privately in your browser and remain separate from fictional demo records.
            </p>

            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g., Alex Morgan"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                id="reg-email"
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="alex.morgan@campus.edu"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-department"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Department
                </label>
                <select
                  id="reg-department"
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-year" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Academic Year
                </label>
                <select
                  id="reg-year"
                  value={regYear}
                  onChange={(e) => setRegYear(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                <span>Create Student Account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
