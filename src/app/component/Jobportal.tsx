'use client';

import React, { useState } from 'react';
import {
  useForm,
  useFieldArray,
  useWatch,
  useFormContext,
  FormProvider,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// ==================== SCHEMA ====================
const jobApplicationSchema = z.object({
  // Personal Info
  firstName: z.string().min(2, 'First name required'),
  lastName: z.string().min(2, 'Last name required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^\+?[\d\s-]{10,}$/, 'Invalid phone number'),
  
  // Address
  address: z.object({
    street: z.string().min(1, 'Street required'),
    city: z.string().min(1, 'City required'),
    state: z.string().min(1, 'State required'),
    zipCode: z.string().regex(/^\d{5}$/, '5-digit ZIP required'),
  }),
  
  // Work Preferences
  position: z.enum(['frontend', 'backend', 'fullstack', 'devops']),
  employmentType: z.enum(['full-time', 'part-time', 'contract']),
  remote: z.boolean(),
  willingToRelocate: z.boolean().optional(),
  
  // Experience (conditional)
  experienceLevel: z.enum(['junior', 'mid', 'senior', 'lead']),
  yearsOfExperience: z.number().min(0).max(40),
  
  // Work History (dynamic array)
  workHistory: z.array(z.object({
    company: z.string().min(1, 'Company name required'),
    title: z.string().min(1, 'Job title required'),
    startDate: z.string().min(1, 'Start date required'),
    endDate: z.string().optional(),
    current: z.boolean(),
    description: z.string().max(500).optional(),
  })).optional(),
  
  // Skills
  skills: z.array(z.string()).min(1, 'Select at least one skill'),
  
  // Education (dynamic array)
  education: z.array(z.object({
    institution: z.string().min(1, 'Institution required'),
    degree: z.string().min(1, 'Degree required'),
    field: z.string().min(1, 'Field required'),
    graduationYear: z.number().min(1950).max(2030),
  })).min(1, 'At least one education entry required'),
  
  // Documents
  resume: z.instanceof(FileList).refine(
    (files: FileList) => files.length > 0, 
    'Resume is required',
  ).refine(
    (files: FileList) => files[0]?.size <= 5 * 1024 * 1024,
    'File must be under 5MB',
  ),
  coverLetter: z.instanceof(FileList).optional(),
  
  // Portfolio
  portfolioUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  githubUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  
  // Terms
  agreeToTerms: z.literal(true, {
    message: 'You must agree to terms',
  }),
});

type ApplicationForm = z.infer<typeof jobApplicationSchema>;

// ==================== FORM STEPS ====================
const FORM_STEPS = [
  { id: 'personal', title: 'Personal Info', fields: ['firstName', 'lastName', 'email', 'phone', 'address'] },
  { id: 'preferences', title: 'Preferences', fields: ['position', 'employmentType', 'remote', 'willingToRelocate'] },
  { id: 'experience', title: 'Experience', fields: ['experienceLevel', 'yearsOfExperience', 'workHistory'] },
  { id: 'skills', title: 'Skills & Education', fields: ['skills', 'education'] },
  { id: 'documents', title: 'Documents', fields: ['resume', 'coverLetter', 'portfolioUrl', 'githubUrl'] },
  { id: 'review', title: 'Review & Submit', fields: ['agreeToTerms'] },
] as const;

// ==================== COMPONENTS ====================

// Progress Bar
const ProgressBar: React.FC<{ currentStep: number }> = ({ currentStep }) => (
  <div className="flex items-center mb-8">
    {FORM_STEPS.map((step, index) => (
      <React.Fragment key={step.id}>
        <div className="flex flex-col items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition ${
              index <= currentStep
                ? 'bg-indigo-500 text-white shadow-lg'
                : 'bg-gray-200 text-gray-500'
            }`}
          >
            {index < currentStep ? '✓' : index + 1}
          </div>
          <span className="text-xs mt-1 text-gray-600 hidden sm:block">{step.title}</span>
        </div>
        {index < FORM_STEPS.length - 1 && (
          <div className={`flex-1 h-1 mx-2 rounded ${
            index < currentStep ? 'bg-indigo-500' : 'bg-gray-200'
          }`} />
        )}
      </React.Fragment>
    ))}
  </div>
);

// Form Input Component (reusable)
interface FormFieldProps {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  className?: string;
}

const FormField: React.FC<FormFieldProps> = ({ name, label, type = 'text', placeholder, className }) => {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name];

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        {...register(name)}
        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition ${
          error
            ? 'border-red-300 focus:ring-red-400 bg-red-50'
            : 'border-gray-300 focus:ring-indigo-400'
        }`}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error.message as string}</p>}
    </div>
  );
};

// Select Field
const SelectField: React.FC<FormFieldProps & { options: { value: string; label: string }[] }> = ({
  name,
  label,
  options,
  className,
}) => {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name];

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        {...register(name)}
        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition ${
          error ? 'border-red-300 focus:ring-red-400' : 'border-gray-300 focus:ring-indigo-400'
        }`}
      >
        <option value="">Select...</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error.message as string}</p>}
    </div>
  );
};

// Toggle Component
const ToggleField: React.FC<{ name: string; label: string }> = ({ name, label }) => {
  const { register } = useFormContext();
  
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <input type="checkbox" {...register(name)} className="sr-only peer" />
      <div className="w-11 h-6 bg-gray-200 peer-checked:bg-indigo-500 rounded-full transition relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition peer-checked:after:translate-x-5" />
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  );
};

// File Upload Component
const FileUpload: React.FC<{
  name: string;
  label: string;
  accept?: string;
  required?: boolean;
}> = ({ name, label, accept, required }) => {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name];
  const [fileName, setFileName] = useState<string>('');

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <input
          type="file"
          accept={accept}
          {...register(name)}
          onChange={(e) => {
            register(name).onChange(e);
            setFileName(e.target.files?.[0]?.name || '');
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className={`px-4 py-3 border-2 border-dashed rounded-lg text-center transition ${
          error ? 'border-red-300 bg-red-50' : 'border-gray-300 hover:border-indigo-400'
        }`}>
          {fileName ? (
            <span className="text-gray-700">📄 {fileName}</span>
          ) : (
            <span className="text-gray-500">Click to upload or drag and drop</span>
          )}
        </div>
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error.message as string}</p>}
    </div>
  );
};

// ==================== STEP COMPONENTS ====================

// Step 1: Personal Info
const PersonalInfoStep: React.FC = () => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold text-gray-800">Personal Information</h2>
    
    <div className="grid grid-cols-2 gap-4">
      <FormField name="firstName" label="First Name" />
      <FormField name="lastName" label="Last Name" />
    </div>
    
    <div className="grid grid-cols-2 gap-4">
      <FormField name="email" label="Email" type="email" />
      <FormField name="phone" label="Phone" type="tel" placeholder="+1 234 567 8900" />
    </div>

    <fieldset className="border rounded-lg p-4">
      <legend className="text-sm font-medium text-gray-700 px-2">Address</legend>
      <FormField name="address.street" label="Street Address" className="mb-3" />
      <div className="grid grid-cols-3 gap-4">
        <FormField name="address.city" label="City" />
        <FormField name="address.state" label="State" />
        <FormField name="address.zipCode" label="ZIP Code" />
      </div>
    </fieldset>
  </div>
);

// Step 2: Preferences
const PreferencesStep: React.FC = () => {
  const remote = useWatch({ name: 'remote' });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Work Preferences</h2>
      
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          name="position"
          label="Position"
          options={[
            { value: 'frontend', label: 'Frontend Developer' },
            { value: 'backend', label: 'Backend Developer' },
            { value: 'fullstack', label: 'Full Stack Developer' },
            { value: 'devops', label: 'DevOps Engineer' },
          ]}
        />
        <SelectField
          name="employmentType"
          label="Employment Type"
          options={[
            { value: 'full-time', label: 'Full Time' },
            { value: 'part-time', label: 'Part Time' },
            { value: 'contract', label: 'Contract' },
          ]}
        />
      </div>

      <div className="space-y-3">
        <ToggleField name="remote" label="Remote Work" />
        {!remote && <ToggleField name="willingToRelocate" label="Willing to Relocate" />}
      </div>
    </div>
  );
};

// Step 3: Experience
const ExperienceStep: React.FC = () => {
  const { control } = useFormContext<ApplicationForm>();
  const { fields, append, remove } = useFieldArray<ApplicationForm, 'workHistory'>({
    control,
    name: 'workHistory',
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Professional Experience</h2>
      
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          name="experienceLevel"
          label="Experience Level"
          options={[
            { value: 'junior', label: 'Junior (0-2 years)' },
            { value: 'mid', label: 'Mid-Level (3-5 years)' },
            { value: 'senior', label: 'Senior (6-10 years)' },
            { value: 'lead', label: 'Lead (10+ years)' },
          ]}
        />
        <FormField name="yearsOfExperience" label="Years of Experience" type="number" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-700">Work History</h3>
          <button
            type="button"
            onClick={() => append({ company: '', title: '', startDate: '', current: false, description: '' })}
            className="px-3 py-1 text-sm bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200"
          >
            + Add Position
          </button>
        </div>

        {fields.length === 0 && (
          <p className="text-gray-400 italic text-center py-4">No work history added yet.</p>
        )}

        <div className="space-y-4">
          {fields.map((field: { id: string }, index: number) => (
            <div key={field.id} className="relative p-4 bg-gray-50 rounded-lg border">
              <button
                type="button"
                onClick={() => remove(index)}
                className="absolute top-2 right-2 text-red-400 hover:text-red-600"
              >
                ✕
              </button>

              <div className="grid grid-cols-2 gap-3">
                <FormField name={`workHistory.${index}.company`} label="Company" />
                <FormField name={`workHistory.${index}.title`} label="Job Title" />
                <FormField name={`workHistory.${index}.startDate`} label="Start Date" type="date" />
                <FormField name={`workHistory.${index}.endDate`} label="End Date" type="date" />
              </div>
              
              <div className="mt-2">
                <ToggleField name={`workHistory.${index}.current`} label="Current Position" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Step 4: Skills & Education
const SkillsEducationStep: React.FC = () => {
  const { control, register, formState: { errors } } = useFormContext<ApplicationForm>();
  const { fields, append, remove } = useFieldArray<ApplicationForm, 'education'>({
    control,
    name: 'education',
  });

  const skills = [
    'React', 'TypeScript', 'Node.js', 'Python', 'AWS',
    'Docker', 'GraphQL', 'Vue.js', 'Angular', 'Java',
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Skills & Education</h2>
      
      {/* Skills */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {skills.map(skill => (
            <label key={skill} className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                value={skill}
                {...register('skills')}
                className="rounded text-indigo-500 focus:ring-indigo-400"
              />
              <span className="text-sm">{skill}</span>
            </label>
          ))}
        </div>
        {/* Skills error */}
        {errors.skills && (
          <p className="mt-1 text-sm text-red-600">{errors.skills?.message as string}</p>
        )}
      </div>

      {/* Education */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-700">Education</h3>
          <button
            type="button"
            onClick={() => append({ institution: '', degree: '', field: '', graduationYear: 2024 })}
            className="px-3 py-1 text-sm bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200"
          >
            + Add Education
          </button>
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => (
            <div key={field.id} className="relative p-4 bg-gray-50 rounded-lg border">
              <button
                type="button"
                onClick={() => remove(index)}
                className="absolute top-2 right-2 text-red-400 hover:text-red-600"
              >
                ✕
              </button>

              <div className="grid grid-cols-2 gap-3">
                <FormField name={`education.${index}.institution`} label="Institution" />
                <FormField name={`education.${index}.degree`} label="Degree" />
                <FormField name={`education.${index}.field`} label="Field of Study" />
                <FormField name={`education.${index}.graduationYear`} label="Graduation Year" type="number" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Step 5: Documents
const DocumentsStep: React.FC = () => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold text-gray-800">Documents & Links</h2>
    
    <div className="space-y-4">
      <FileUpload
        name="resume"
        label="Resume"
        accept=".pdf,.doc,.docx"
        required
      />
      <FileUpload
        name="coverLetter"
        label="Cover Letter (Optional)"
        accept=".pdf,.doc,.docx"
      />
    </div>

    <div className="grid grid-cols-2 gap-4">
      <FormField name="portfolioUrl" label="Portfolio URL" type="url" placeholder="https://" />
      <FormField name="githubUrl" label="GitHub URL" type="url" placeholder="https://" />
    </div>
  </div>
);

// Step 6: Review & Submit
const ReviewStep: React.FC = () => {
  const { getValues, register, formState: { errors } } = useFormContext<ApplicationForm>();
  const data = getValues();

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Review Your Application</h2>
      
      <div className="space-y-4">
        <Section title="Personal Information">
          <p>{data.firstName} {data.lastName}</p>
          <p>{data.email} | {data.phone}</p>
          <p>{data.address.street}, {data.address.city}, {data.address.state} {data.address.zipCode}</p>
        </Section>

        <Section title="Work Preferences">
          <p>Position: <span className="capitalize">{data.position}</span></p>
          <p>Type: <span className="capitalize">{data.employmentType}</span></p>
          <p>Remote: {data.remote ? 'Yes' : 'No'}</p>
        </Section>

        <Section title="Experience">
          <p>Level: <span className="capitalize">{data.experienceLevel}</span></p>
          <p>Years: {data.yearsOfExperience}</p>
          {data.workHistory && data.workHistory.length > 0 && (
            <p>Past positions: {data.workHistory.length}</p>
          )}
        </Section>

        <Section title="Skills & Education">
          <div className="flex flex-wrap gap-1">
            {data.skills?.map(skill => (
              <span key={skill} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-sm">
                {skill}
              </span>
            ))}
          </div>
          <p className="mt-2">Education entries: {data.education?.length || 0}</p>
        </Section>

        <Section title="Documents">
          <p>Resume: {data.resume?.[0]?.name || 'Not uploaded'}</p>
          <p>Cover Letter: {data.coverLetter?.[0]?.name || 'Not uploaded'}</p>
          {data.portfolioUrl && <p>Portfolio: {data.portfolioUrl}</p>}
          {data.githubUrl && <p>GitHub: {data.githubUrl}</p>}
        </Section>
      </div>

      <label className="flex items-start gap-3 p-4 border rounded-lg bg-gray-50">
        <input
          type="checkbox"
          {...register('agreeToTerms')}
          className="mt-1 rounded text-indigo-500 focus:ring-indigo-400"
        />
        <span className="text-sm text-gray-600">
          I confirm that all information provided is accurate and I agree to the Terms of Service and Privacy Policy.
        </span>
      </label>
      {errors.agreeToTerms && (
        <p className="text-sm text-red-600">{errors.agreeToTerms?.message as string}</p>
      )}
    </div>
  );
};

// Review Section Helper
const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-gray-50 rounded-lg p-4">
    <h3 className="font-semibold text-gray-700 mb-2">{title}</h3>
    <div className="text-sm text-gray-600 space-y-1">{children}</div>
  </div>
);

// ==================== WIZARD CONTROLLER ====================
const ApplicationWizard: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  
  const methods = useForm<ApplicationForm>({
    resolver: zodResolver(jobApplicationSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: { street: '', city: '', state: '', zipCode: '' },
      position: undefined,
      employmentType: undefined,
      remote: false,
      willingToRelocate: false,
      experienceLevel: undefined,
      yearsOfExperience: 0,
      workHistory: [],
      skills: [],
      education: [{ institution: '', degree: '', field: '', graduationYear: 2024 }],
      portfolioUrl: '',
      githubUrl: '',
      agreeToTerms: false as ApplicationForm['agreeToTerms'],
    },
    mode: 'onTouched',
  });

  const [isSubmitted, setIsSubmitted] = useState(false);
  const currentStepConfig = FORM_STEPS[currentStep];
  const isLastStep = currentStep === FORM_STEPS.length - 1;

  const handleNext = async () => {
    const fieldsToValidate = currentStepConfig.fields;
    const isValid = await methods.trigger(fieldsToValidate as Parameters<typeof methods.trigger>[0]);
    
    if (isValid) {
      if (isLastStep) {
        await methods.handleSubmit(onSubmit)();
      } else {
        setCurrentStep(prev => prev + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const onSubmit = async (data: ApplicationForm) => {
    console.log('Submitted:', data);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Application Submitted!</h2>
        <p className="text-gray-600 mb-6">We&apos;ll review your application and get back to you within 5 business days.</p>
        <button
          onClick={() => {
            setIsSubmitted(false);
            setCurrentStep(0);
            methods.reset();
          }}
          className="px-6 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
        >
          Submit Another Application
        </button>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <div className="max-w-3xl mx-auto">
        <ProgressBar currentStep={currentStep} />
        
        <form onSubmit={(e) => e.preventDefault()}>
          {/* Step Content */}
          <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8 mb-6">
            {currentStep === 0 && <PersonalInfoStep />}
            {currentStep === 1 && <PreferencesStep />}
            {currentStep === 2 && <ExperienceStep />}
            {currentStep === 3 && <SkillsEducationStep />}
            {currentStep === 4 && <DocumentsStep />}
            {currentStep === 5 && <ReviewStep />}
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setCurrentStep(prev => prev - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition font-medium"
              >
                ← Previous
              </button>
            ) : (
              <div />
            )}
            
            <button
              type="button"
              onClick={handleNext}
              disabled={methods.formState.isSubmitting}
              className={`px-6 py-3 rounded-lg font-medium transition flex items-center gap-2 ${
                isLastStep
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : 'bg-indigo-500 text-white hover:bg-indigo-600'
              } disabled:opacity-50`}
            >
              {methods.formState.isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Submitting...
                </>
              ) : isLastStep ? (
                'Submit Application ✓'
              ) : (
                'Next →'
              )}
            </button>
          </div>
        </form>

        {/* Dev Tools Info */}
        <div className="mt-8 bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">🔍 Form State</h3>
          <div className="text-xs text-gray-500 space-y-1">
            <p>Step: {currentStep + 1} of {FORM_STEPS.length}</p>
            <p>Form Valid: {methods.formState.isValid ? '✅' : '❌'}</p>
            <p>Dirty Fields: {Object.keys(methods.formState.dirtyFields).length}</p>
            <p>Errors: {Object.keys(methods.formState.errors).length}</p>
            <p>Submit Count: {methods.formState.submitCount}</p>
          </div>
        </div>
      </div>
    </FormProvider>
  );
};

// ==================== APP ====================
const App: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 py-12 px-4">
    <div className="max-w-5xl mx-auto">
      <h1 className="text-4xl font-bold text-gray-800 text-center mb-2">
        💼 Job Application Portal
      </h1>
      <p className="text-gray-500 text-center mb-10">
        Advanced forms with React Hook Form + Zod validation
      </p>
      
      <ApplicationWizard />
    </div>
  </div>
);

export default App;