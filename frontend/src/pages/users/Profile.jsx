import { useState, useEffect } from 'react'
import { auth } from '../../firebase/firebaseConfig'
import { getUserDocument } from '../../firebase/services/auth'
import { updateDoc, doc } from 'firebase/firestore'
import { db } from '../../firebase/firebaseConfig'
import {
  User, Mail, Phone, Shield, Calendar, Edit3,
  Save, X, ChevronDown, RefreshCw, AlertCircle, CheckCircle
} from 'lucide-react'

const Profile = () => {
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState(null)
  const [showRefund, setShowRefund] = useState(false)
  const [refundReason, setRefundReason] = useState('')
  const [refundOrderId, setRefundOrderId] = useState('')
  const [submittingRefund, setSubmittingRefund] = useState(false)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getUserDocument()
      setUserData(data)
      setEditForm({
        displayName: data.displayName || '',
        contact_no: data.contact_no || '',
      })
    } catch {
      setError('Failed to load profile.')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid)
      await updateDoc(userRef, {
        displayName: editForm.displayName,
        contact_no: editForm.contact_no,
        updatedAt: new Date()
      })
      setUserData(prev => ({ ...prev, ...editForm }))
      setEditing(false)
      setSuccessMsg('Profile updated successfully.')
      setTimeout(() => setSuccessMsg(null), 3000)
    } catch {
      setError('Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleRefundSubmit = async () => {
    if (!refundOrderId.trim() || !refundReason.trim()) {
      setError('Please fill in all refund fields.')
      return
    }
    setSubmittingRefund(true)
    try {
      const refundRef = doc(db, 'users', auth.currentUser.uid, 'refunds', refundOrderId)
      await updateDoc(refundRef, {}).catch(async () => {
        const { collection, addDoc } = await import('firebase/firestore')
        await addDoc(collection(db, 'users', auth.currentUser.uid, 'refunds'), {
          orderId: refundOrderId,
          reason: refundReason,
          status: 'pending',
          requestedAt: new Date(),
          uid: auth.currentUser.uid
        })
      })
      setShowRefund(false)
      setRefundOrderId('')
      setRefundReason('')
      setSuccessMsg('Refund request submitted successfully.')
      setTimeout(() => setSuccessMsg(null), 3000)
    } catch {
      setError('Failed to submit refund request.')
    } finally {
      setSubmittingRefund(false)
    }
  }

  const formatDate = (val) => {
    if (!val) return '—'
    const d = val?.toDate ? val.toDate() : new Date(val)
    return d.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const getRoleBadge = (role) => {
    const map = {
      Admin:  { bg: '#ede9fe', color: '#7c3aed' },
      Vendor: { bg: '#dbeafe', color: '#1d4ed8' },
      User:   { bg: '#d1fae5', color: '#065f46' },
    }
    const s = map[role] || { bg: '#f3f4f6', color: '#374151' }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold"
        style={{ background: s.bg, color: s.color }}>
        <Shield size={10} /> {role}
      </span>
    )
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20 text-gray-400 gap-2">
      <RefreshCw size={18} className="animate-spin" /> Loading profile...
    </div>
  )

  return (
    <div className="p-4 max-w-xl mx-auto">

      {/* Toast */}
      {successMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 bg-emerald-500 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-lg">
          <CheckCircle size={15} /> {successMsg}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm mb-4">
          <AlertCircle size={15} /> {error}
          <button onClick={() => setError(null)} className="ml-auto"><X size={13} /></button>
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {/* Header banner */}
        <div className="h-24 bg-gradient-to-r from-indigo-500 to-purple-600" />

        {/* Avatar + name */}
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10 mb-4">
            <div className="w-20 h-20 rounded-2xl border-4 border-white shadow-md bg-indigo-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-indigo-500">
                {userData?.displayName?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <Edit3 size={14} /> Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(false)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  <X size={14} /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-500 text-white hover:bg-indigo-600 transition-colors disabled:opacity-50"
                >
                  <Save size={14} /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>

          {/* Name + role */}
          {editing ? (
            <input
              value={editForm.displayName}
              onChange={e => setEditForm(p => ({ ...p, displayName: e.target.value }))}
              className="text-xl font-bold text-gray-900 border-b-2 border-indigo-300 focus:outline-none w-full mb-1 bg-transparent"
            />
          ) : (
            <h2 className="text-xl font-bold text-gray-900">{userData?.displayName || '—'}</h2>
          )}
          <div className="mt-1">{getRoleBadge(userData?.role)}</div>

          {/* Info rows */}
          <div className="mt-6 space-y-4">

            {/* Email — never editable */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                <Mail size={16} className="text-blue-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-800 truncate">{userData?.email || '—'}</p>
              </div>
              {userData?.emailVerified && (
                <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold flex-shrink-0">
                  Verified
                </span>
              )}
            </div>

            {/* Phone */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
                <Phone size={16} className="text-green-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">Contact Number</p>
                {editing ? (
                  <input
                    value={editForm.contact_no}
                    onChange={e => setEditForm(p => ({ ...p, contact_no: e.target.value }))}
                    placeholder="Enter contact number"
                    className="text-sm font-medium text-gray-800 border-b border-indigo-300 focus:outline-none w-full bg-transparent"
                  />
                ) : (
                  <p className="text-sm font-medium text-gray-800">{userData?.contact_no || '—'}</p>
                )}
              </div>
            </div>

            {/* Member since */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
                <Calendar size={16} className="text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Member Since</p>
                <p className="text-sm font-medium text-gray-800">{formatDate(userData?.createdAt)}</p>
              </div>
            </div>

            {/* Last login */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                <User size={16} className="text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Last Login</p>
                <p className="text-sm font-medium text-gray-800">{formatDate(userData?.lastLoginAt)}</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Request Refund dropdown */}
      <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <button
          onClick={() => setShowRefund(p => !p)}
          className="w-full flex items-center justify-between px-5 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <span className="flex items-center gap-2">
            <RefreshCw size={15} className="text-indigo-500" />
            Request a Refund
          </span>
          <ChevronDown
            size={16}
            className={`text-gray-400 transition-transform ${showRefund ? 'rotate-180' : ''}`}
          />
        </button>

        {showRefund && (
          <div className="px-5 pb-5 space-y-3 border-t border-gray-50">
            <div className="mt-3">
              <label className="text-xs text-gray-500 font-medium">Order ID</label>
              <input
                value={refundOrderId}
                onChange={e => setRefundOrderId(e.target.value)}
                placeholder="e.g. A1B2C3D4"
                className="mt-1 w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">Reason for Refund</label>
              <textarea
                value={refundReason}
                onChange={e => setRefundReason(e.target.value)}
                placeholder="Describe the issue..."
                rows={3}
                className="mt-1 w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
              />
            </div>
            <button
              onClick={handleRefundSubmit}
              disabled={submittingRefund}
              className="w-full bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-50"
            >
              {submittingRefund ? 'Submitting...' : 'Submit Refund Request'}
            </button>
          </div>
        )}
      </div>

    </div>
  )
}

export default Profile