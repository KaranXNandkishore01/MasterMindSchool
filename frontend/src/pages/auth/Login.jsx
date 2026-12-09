import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { login, clearError, reset } from '../../features/auth/authSlice';
import { Lock, Mail, GraduationCap, Eye, EyeOff, AlertCircle } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({
    managementId: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(true);
  const [errorNotice, setErrorNotice] = useState('');

  const idInputRef = useRef(null);
  const { managementId, password } = formData;

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    localStorage.removeItem('rememberedMgmtId');
    return () => {
      dispatch(reset());
    };
  }, [dispatch]);

  useEffect(() => {
    if (isSuccess || user) {
      dispatch(reset());
      if (user?.role === 'Teacher') {
        navigate('/teacher/dashboard');
      } else if (user?.role === 'Management' || user?.role === 'Admin') {
        navigate('/management/dashboard');
      } else {
        navigate('/');
      }
    }
  }, [user, isSuccess, navigate, dispatch]);

  const onChange = (e) => {
    if (errorNotice) setErrorNotice('');
    if (isError) dispatch(clearError());
    setFormData((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrorNotice('');
    dispatch(clearError());

    const trimmedId = managementId.trim();
    const trimmedPassword = password.trim();

    if (!trimmedId || !trimmedPassword) {
      return;
    }

    localStorage.removeItem('rememberedMgmtId');

    const userData = { managementId: trimmedId, password: trimmedPassword };
    const result = await dispatch(login(userData));
    if (login.rejected.match(result)) {
      setErrorNotice(result.payload || 'Wrong password');
      setFormData((prev) => ({ ...prev, password: '' }));
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#202020] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 bg-[#151B4B] rounded-lg mx-auto flex items-center justify-center text-white mb-4">
          <GraduationCap className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-1">
          TheVisarg International Academy, Panchmari
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] tracking-[-0.025em]">
          Portal Sign In
        </h2>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-8 rounded-lg border border-[#D9D9D9] shadow-sm">
          <form className="space-y-5" onSubmit={onSubmit} autoComplete="off">
            <input type="text" name="decoy_username" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <input type="password" name="decoy_password" tabIndex={-1} autoComplete="new-password" className="hidden" aria-hidden="true" />

            {/* Quick Role Selection Pills */}
            <div className="bg-[#F7F7F7] p-3 rounded-md border border-[#D9D9D9]">
              <span className="block text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-[#737373] mb-2">
                Quick Role Selector
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrorNotice('');
                    dispatch(clearError());
                    setIsReadOnly(false);
                    setFormData({ managementId: 'teacher_mmps', password: '' });
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded-md bg-white text-[#202020] hover:border-[#151B4B] hover:text-[#151B4B] border border-[#D9D9D9] transition-colors text-center cursor-pointer"
                >
                  Class Teacher
                  <span className="block text-[10px] text-[#737373] font-normal mt-0.5">teacher_mmps</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorNotice('');
                    dispatch(clearError());
                    setIsReadOnly(false);
                    setFormData({ managementId: 'mastersagar_mgt', password: '' });
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded-md bg-white text-[#202020] hover:border-[#151B4B] hover:text-[#151B4B] border border-[#D9D9D9] transition-colors text-center cursor-pointer"
                >
                  Management
                  <span className="block text-[10px] text-[#737373] font-normal mt-0.5">mastersagar_mgt</span>
                </button>
              </div>
            </div>

            {(errorNotice || (isError && message)) && (
              <div
                role="alert"
                className="flex items-center gap-2.5 bg-red-50 border border-red-300 px-3.5 py-2.5 rounded-md animate-fade-in"
              >
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                <p className="text-xs sm:text-sm text-red-700 font-semibold">
                  {errorNotice || message}
                </p>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#737373] mb-1.5">
                Management ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-[#737373]" strokeWidth={1.75} />
                </div>
                <input
                  ref={idInputRef}
                  type="text"
                  name="managementId"
                  value={managementId}
                  onChange={onChange}
                  readOnly={isReadOnly}
                  onFocus={() => setIsReadOnly(false)}
                  onTouchStart={() => setIsReadOnly(false)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  className="swiss-input block w-full text-sm px-3.5 py-2.5 pl-10"
                  placeholder="e.g. teacher_mmps or mastersagar_mgt"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#737373] mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-[#737373]" strokeWidth={1.75} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={onChange}
                  readOnly={isReadOnly}
                  onFocus={() => setIsReadOnly(false)}
                  onTouchStart={() => setIsReadOnly(false)}
                  autoComplete="new-password"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  className="swiss-input block w-full text-sm px-3.5 py-2.5 pl-10 pr-10"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer text-[#737373] hover:text-[#202020]"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full swiss-btn-primary py-2.5 px-4 text-sm flex justify-center items-center cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Sign In'
              )}
            </button>

            <div className="pt-4 border-t border-[#D9D9D9] flex items-center justify-between text-xs text-[#737373]">
              <span>Support: <span className="font-semibold text-[#202020]">support@thevisargindore.com</span></span>
              <Link to="/" className="text-[#151B4B] hover:underline font-medium">
                Return Home
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
