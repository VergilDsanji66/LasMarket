import { useState, useEffect } from "react";
import { getUserData, signOut } from "../firebase/services/auth";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Menu, X, ShoppingCart, User, LogOut, Package, Home } from 'lucide-react';

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { userLoggedIn, currentUser } = useAuth();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserData = async () => {
            if (!currentUser?.uid) { setLoading(false); return; }
            try {
                const data = await getUserData(currentUser.uid);
                setUserData(data);
            } catch (error) {
                console.error("Error fetching user data:", error);
            } finally {
                setLoading(false);
            }
        };
        if (userLoggedIn && currentUser) fetchUserData();
        else { setLoading(false); setUserData(null); }
    }, [userLoggedIn, currentUser]);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
        setIsMenuOpen(false);
    };

    const closeMenu = () => setIsMenuOpen(false);

    const navLinks = [
        { to: '/', label: 'Home', icon: Home },
        { to: '/cart', label: 'Cart', icon: ShoppingCart },
        ...(userLoggedIn  ? [
            { to: '/orders', label: 'Orders', icon: Package },
            { to: '/profile', label: 'Profile', icon: User }
        ] : []),
        ...(userLoggedIn && userData?.role === 'Admin' ? [{ to: '/vendor/inventory', label: 'Inventory', icon: Package },] : []),
    ];

    const isActive = (path) => location.pathname === path;

    const Logo = () => (
        <Link to="/" onClick={closeMenu} className="flex flex-col items-start group">
            <div className="flex items-baseline gap-0.5">
                <span className="text-3xl font-black text-yellow-400 group-hover:text-yellow-300 transition-colors leading-none">
                    L
                </span>
                <span className="text-lg font-bold text-white tracking-tight border-b-2 border-yellow-400 pb-0.5">
                    ASLAS24
                </span>
            </div>
            <span className="text-[10px] text-yellow-300/70 tracking-widest font-medium uppercase -mt-0.5">
                Home of Premium Chickens
            </span>
        </Link>
    );

    if (loading) return (
        <nav className="fixed top-0 w-full z-50 bg-blue-600 h-16 md:h-20 flex items-center px-6">
            <Logo />
        </nav>
    );

    return (
        <>
            <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
                scrolled
                    ? 'bg-blue-700/95 backdrop-blur-md shadow-lg shadow-blue-900/20'
                    : 'bg-blue-600'
            }`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16 md:h-20">

                        <Logo />

                        {/* Desktop nav links */}
                        <div className="hidden md:flex items-center gap-1">
                            {navLinks.map(({ to, label, icon: Icon }) => (
                                <Link
                                    key={to}
                                    to={to}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
                                        ${isActive(to)
                                            ? 'bg-white/20 text-white shadow-inner'
                                            : 'text-blue-100 hover:bg-white/10 hover:text-white'}`}
                                >
                                    <Icon size={15} />
                                    {label}
                                </Link>
                            ))}
                        </div>

                        {/* Desktop auth */}
                        <div className="hidden md:flex items-center gap-3">
                            {userLoggedIn ? (
                                <button
                                    onClick={handleSignOut}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-white/10 hover:bg-red-500 text-white border border-white/20 hover:border-red-400 transition-all duration-200"
                                >
                                    <LogOut size={15} />
                                    Sign Out
                                </button>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <Link to="/login"
                                        className="px-4 py-2 rounded-xl text-sm font-semibold text-blue-900 bg-yellow-400 hover:bg-yellow-300 transition-all duration-200">
                                        Login
                                    </Link>
                                    <Link to="/signup"
                                        className="px-4 py-2 rounded-xl text-sm font-semibold text-yellow-300 border-2 border-yellow-400/60 hover:bg-yellow-400 hover:text-blue-900 transition-all duration-200">
                                        Sign Up
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Mobile hamburger */}
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="md:hidden p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
                            aria-label="Toggle menu"
                        >
                            {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Mobile menu overlay */}
            {isMenuOpen && (
                <div
                    className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
                    onClick={closeMenu}
                />
            )}

            {/* Mobile slide-down menu */}
            <div className={`md:hidden fixed top-16 left-0 right-0 z-50 transition-all duration-300 ease-in-out
                ${isMenuOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-4 pointer-events-none'}`}>
                <div className="mx-4 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">

                    {/* Nav links */}
                    <div className="p-3 space-y-1">
                        {navLinks.map(({ to, label, icon: Icon }) => (
                            <Link
                                key={to}
                                to={to}
                                onClick={closeMenu}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                                    ${isActive(to)
                                        ? 'bg-blue-600 text-white'
                                        : 'text-gray-700 hover:bg-gray-50'}`}
                            >
                                <Icon size={16} />
                                {label}
                            </Link>
                        ))}
                    </div>

                    {/* Auth section */}
                    <div className="p-3 pt-0 border-t border-gray-100">
                        {userLoggedIn ? (
                            <button
                                onClick={handleSignOut}
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200 mt-3"
                            >
                                <LogOut size={15} />
                                Sign Out
                            </button>
                        ) : (
                            <div className="flex flex-col gap-2 mt-3">
                                <Link to="/login" onClick={closeMenu}
                                    className="w-full text-center py-3 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                                    Login
                                </Link>
                                <Link to="/signup" onClick={closeMenu}
                                    className="w-full text-center py-3 rounded-xl text-sm font-semibold border-2 border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors">
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Spacer */}
            <div className="h-16 md:h-20" />
        </>
    );
};

export default Navbar;