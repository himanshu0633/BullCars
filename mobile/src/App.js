import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import Video from 'react-native-video';
import { api, clearTokens, saveTokens } from './api/client';
import { colors } from './theme/colors';

const logo = require('../assets/logo.jpeg');
const splashVideo = require('../assets/splash.mp4');

const initialForm = { name: '', mobile: '', email: '', password: '', accountType: 'personal', referredBy: '' };
const tabLabels = {
  market: 'Market',
  booking: 'Bookings',
  'cab offers': 'Cab Offers',
  ride_share: 'Ride Share',
  sales: 'Sales',
  ops: 'Ops',
  features: 'Features',
  reviews: 'Reviews',
  money: 'Money',
  trust: 'Trust',
  crm: 'CRM',
  disputes: 'Disputes',
  partner: 'Partner',
  business: 'Business',
  profile: 'Profile',
  admin: 'Admin',
  'admin money': 'Money',
  'admin trust': 'Trust',
  business_dashboard: 'Dashboard',
  fleet: 'Fleet',
  analytics: 'Analytics',
  drivers: 'Drivers',
  business_documents: 'My Documents'
};
const kycIdTypes = ['aadhaar', 'pan', 'voter_id', 'passport', 'driving_license'];
const initialBusinessKyc = { kycConsent: false, kycIdType: 'aadhaar', kycIdNumber: '', kycFrontImage: '', kycBackImage: '' };
const initialVehicleForm = {
  businessId: '',
  vehicleType: 'car',
  serviceType: 'self_drive',
  brand: '',
  model: '',
  variant: '',
  fuelType: 'petrol',
  transmission: 'manual',
  registrationNumber: '',
  imageUrl: '',
  rcImage: '',
  hasInsurance: true,
  insuranceImage: '',
  insuranceValidTill: '',
  hasYellowNumberPlate: false,
  hasPermit: false,
  permitImage: '',
  permitStates: '',
  permitValidTill: '',
  registeredOwnerName: '',
  ownerRelation: 'self',
  ownerContactEmail: '',
  ownerContactMobile: '',
  ac: false,
  alloyWheels: false,
  bassTube: false,
  screen: false,
  sunroof: false
};

export default function App() {
  const [user, setUser] = useState(null);
  const [introStep, setIntroStep] = useState('splash');
  const [language, setLanguage] = useState('English');
  const [tab, setTab] = useState('market');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(initialForm);
  const [emailOtp, setEmailOtp] = useState('');
  const [awaitingEmailOtp, setAwaitingEmailOtp] = useState(false);
  const [district, setDistrict] = useState('');
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [business, setBusiness] = useState({ businessName: '', ownerName: '', mobile: '', businessType: 'self_drive', district: '', city: '', ...initialBusinessKyc });
  const [myBusinesses, setMyBusinesses] = useState([]);
  const [vehicleForm, setVehicleForm] = useState(initialVehicleForm);
  const [loginKyc, setLoginKyc] = useState(initialBusinessKyc);
  const [showLoginKyc, setShowLoginKyc] = useState(false);
  const [partnerType, setPartnerType] = useState('vehicle_partner');

  // Customer & Business Mode States
  const [appMode, setAppMode] = useState('customer'); // customer / business
  const [profileEdit, setProfileEdit] = useState({ dob: '', gender: 'unspecified', state: '', district: '', city: '', pincode: '' });
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState({ label: 'Home', address: '' });
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [newContact, setNewContact] = useState({ name: '', relation: '', mobile: '', email: '' });
  const [wishlist, setWishlist] = useState({ vehicles: [], rides: [], owners: [] });
  const [blockedOwners, setBlockedOwners] = useState([]);
  const [favouriteOwners, setFavouriteOwners] = useState([]);
  const [preferences, setPreferences] = useState({
    selfDrive: { transmission: '', fuelType: '', vehicleType: '', budgetMin: 0, budgetMax: 10000 },
    rideShare: { womenOnly: false, acOnly: false, nonSmoking: false, petsAllowed: false, musicPreference: '' }
  });
  const [availablePlans, setAvailablePlans] = useState([]);
  const [activePlans, setActivePlans] = useState([]);
  const [documentRequest, setDocumentRequest] = useState({ documentType: 'drivingLicense', dlNumber: '', frontImage: '', backImage: '', expiryDate: '', reason: '' });

  useEffect(() => {
    AsyncStorage.getItem('accessToken').then((token) => {
      if (token) loadMe().catch(() => clearTokens());
    });
    searchVehicles();
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') setTab('admin');
  }, [user?.role]);

  useEffect(() => {
    if (!user) return;
    if (tab === 'booking') loadBookings();
    if (tab === 'business') loadMyBusinesses();
    if (tab === 'market') searchVehicles();
  }, [tab, user?._id]);

  const tabs = useMemo(() => {
    if (user?.role === 'admin') return ['admin', 'admin money', 'admin trust', 'profile'];
    if (appMode === 'business') {
      return ['business_dashboard', 'fleet', 'analytics', 'drivers', 'profile'];
    }
    return ['market', 'booking', 'cab offers', 'ride_share', 'sales', 'ops', 'features', 'money', 'trust', 'reviews', 'crm', 'disputes', 'partner', 'business', 'profile'];
  }, [user?.role, appMode]);

  async function loadMe() {
    const res = await api('/users/me');
    setUser(res.data);
    if (res.data.role === 'admin') setTab('admin');
    
    // Set customer sub-collection attributes
    if (res.data.savedAddresses) setSavedAddresses(res.data.savedAddresses);
    if (res.data.emergencyContacts) setEmergencyContacts(res.data.emergencyContacts);
    if (res.data.blockedOwners) setBlockedOwners(res.data.blockedOwners);
    if (res.data.favouriteOwners) setFavouriteOwners(res.data.favouriteOwners);
    if (res.data.preferences) setPreferences({ ...preferences, ...res.data.preferences });
    if (res.data.dob) {
      setProfileEdit({
        dob: res.data.dob.split('T')[0],
        gender: res.data.gender || 'unspecified',
        state: res.data.address?.state || '',
        district: res.data.address?.district || '',
        city: res.data.address?.city || '',
        pincode: res.data.address?.pincode || ''
      });
    }
    loadUserPlans();
    loadAvailablePlans();
  }

  async function loadBookings() {
    try {
      const res = await api('/bookings/mine');
      setBookings(res.data);
    } catch {
      setBookings([]);
    }
  }

  async function authenticate() {
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { identifier: form.mobile || form.email, password: form.password } : form;
      const res = await api(endpoint, { method: 'POST', body: JSON.stringify(body) });
      if (mode === 'register' && res.data.requiresEmailVerification) {
        setAwaitingEmailOtp(true);
        Alert.alert('BullCars', res.data.otp ? `${res.message}\nDev OTP: ${res.data.otp}` : res.message);
        return;
      }
      await saveTokens(res.data.accessToken, res.data.refreshToken);
      setUser(res.data.user);
      if (res.data.user.role === 'admin') setTab('admin');
      await loadMe();
      await loadBookings();
      Alert.alert('BullCars', res.message);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong';
      if (message.toLowerCase().includes('kyc')) setShowLoginKyc(true);
      Alert.alert('BullCars', message);
    }
  }

  async function verifyEmailOtp() {
    try {
      const res = await api('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, otp: emailOtp })
      });
      await saveTokens(res.data.accessToken, res.data.refreshToken);
      setUser(res.data.user);
      setAwaitingEmailOtp(false);
      setEmailOtp('');
      if (res.data.user.role === 'admin') setTab('admin');
      await loadMe();
      await loadBookings();
      Alert.alert('BullCars', res.message);
    } catch (error) {
      Alert.alert('BullCars', error instanceof Error ? error.message : 'OTP verify failed');
    }
  }

  async function resendEmailOtp() {
    try {
      const res = await api('/auth/resend-email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: form.email })
      });
      Alert.alert('BullCars', res.data.otp ? `${res.message}\nDev OTP: ${res.data.otp}` : res.message);
    } catch (error) {
      Alert.alert('BullCars', error instanceof Error ? error.message : 'OTP resend failed');
    }
  }

  async function searchVehicles() {
    try {
      const query = district ? `?district=${encodeURIComponent(district)}` : '';
      const res = await api(`/vehicles/search${query}`);
      setVehicles(res.data);
    } catch {
      setVehicles([]);
    }
  }

  async function createBooking(vehicle) {
    if (!user) return Alert.alert('Login required', 'Booking request ke liye pehle login karein.');
    const ownerId = typeof vehicle.ownerId === 'string' ? vehicle.ownerId : vehicle.ownerId._id;
    try {
      const res = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: vehicle._id,
          ownerId,
          serviceType: vehicle.serviceTypes[0],
          pickupLocation: district || vehicle.city || 'Customer pickup',
          pickupDate: new Date().toISOString()
        })
      });
      Alert.alert('Booking', res.message);
      loadBookings();
    } catch (error) {
      Alert.alert('Booking', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function applyPartner() {
    try {
      const res = await api('/partners/apply', { method: 'POST', body: JSON.stringify({ partnerType }) });
      Alert.alert('Partner', res.message);
      loadMe();
    } catch (error) {
      Alert.alert('Partner', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function submitBusiness() {
    try {
      const res = await api('/businesses', { method: 'POST', body: JSON.stringify(business) });
      Alert.alert('Business', res.message);
      loadMyBusinesses();
    } catch (error) {
      Alert.alert('Business', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function loadMyBusinesses() {
    try {
      const res = await api('/businesses/mine');
      const records = res.data || [];
      setMyBusinesses(records);
      const approved = records.find((item) => item.approvalStatus === 'approved');
      if (approved && !vehicleForm.businessId) {
        setVehicleForm((current) => ({
          ...current,
          businessId: approved._id,
          serviceType: approved.businessType === 'car_sell' ? current.serviceType : approved.businessType
        }));
        setBusiness((current) => ({
          ...current,
          district: current.district || approved.district || '',
          city: current.city || approved.city || ''
        }));
      }
    } catch {
      setMyBusinesses([]);
    }
  }

  async function registerVehicle() {
    const missing = [];
    if (!vehicleForm.businessId) missing.push('business');
    if (!vehicleForm.brand) missing.push('brand');
    if (!vehicleForm.model) missing.push('model');
    if (!vehicleForm.variant) missing.push('variant');
    if (!vehicleForm.registrationNumber) missing.push('registration number');
    if (!vehicleForm.imageUrl) missing.push('car image');
    if (!vehicleForm.rcImage) missing.push('RC image');
    if (vehicleForm.hasInsurance && !vehicleForm.insuranceValidTill) missing.push('insurance valid till');
    if (vehicleForm.hasPermit && (!vehicleForm.permitStates || !vehicleForm.permitValidTill)) missing.push('permit details');
    if (!vehicleForm.registeredOwnerName) missing.push('registered owner');
    if (vehicleForm.ownerRelation === 'other' && (!vehicleForm.ownerContactEmail || !vehicleForm.ownerContactMobile)) missing.push('owner contact');
    if (missing.length) return Alert.alert('Vehicle', `Required: ${missing.join(', ')}`);

    try {
      const res = await api('/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          ownerType: 'business',
          businessId: vehicleForm.businessId,
          vehicleType: vehicleForm.vehicleType,
          serviceTypes: [vehicleForm.serviceType],
          brand: vehicleForm.brand,
          model: vehicleForm.model,
          variant: vehicleForm.variant,
          fuelType: vehicleForm.fuelType,
          transmission: vehicleForm.transmission,
          registrationNumber: vehicleForm.registrationNumber,
          images: vehicleForm.imageUrl ? [vehicleForm.imageUrl] : [],
          rcImage: vehicleForm.rcImage,
          hasInsurance: vehicleForm.hasInsurance,
          insuranceImage: vehicleForm.insuranceImage,
          insuranceValidTill: vehicleForm.hasInsurance ? vehicleForm.insuranceValidTill : undefined,
          hasYellowNumberPlate: vehicleForm.hasYellowNumberPlate,
          hasPermit: vehicleForm.hasPermit,
          permitImage: vehicleForm.permitImage,
          permitStates: vehicleForm.hasPermit ? vehicleForm.permitStates.split(',').map((item) => item.trim()).filter(Boolean) : [],
          permitValidTill: vehicleForm.hasPermit ? vehicleForm.permitValidTill : undefined,
          registeredOwnerName: vehicleForm.registeredOwnerName,
          ownerRelation: vehicleForm.ownerRelation,
          ownerContactEmail: vehicleForm.ownerRelation === 'other' ? vehicleForm.ownerContactEmail : undefined,
          ownerContactMobile: vehicleForm.ownerRelation === 'other' ? vehicleForm.ownerContactMobile : undefined,
          features: {
            ac: vehicleForm.ac,
            alloyWheels: vehicleForm.alloyWheels,
            bassTube: vehicleForm.bassTube,
            screen: vehicleForm.screen,
            sunroof: vehicleForm.sunroof
          },
          district: business.district,
          city: business.city
        })
      });
      Alert.alert('Vehicle', res.message);
      setVehicleForm(initialVehicleForm);
    } catch (error) {
      Alert.alert('Vehicle', error instanceof Error ? error.message : 'Vehicle submit failed');
    }
  }

  async function submitLoginKyc() {
    try {
      const identifier = form.email || form.mobile;
      const res = await api('/businesses/kyc', {
        method: 'POST',
        body: JSON.stringify({
          ...(identifier.includes('@') ? { email: identifier } : { mobile: identifier }),
          ...loginKyc,
          kycConsent: true
        })
      });
      setShowLoginKyc(false);
      Alert.alert('Business KYC', res.message);
    } catch (error) {
      Alert.alert('Business KYC', error instanceof Error ? error.message : 'KYC submit failed');
    }
  }

  async function loadUserPlans() {
    try {
      const res = await api('/users/plans');
      setActivePlans(res.data);
    } catch (err) {
      console.log('Plans fetch failed', err);
    }
  }

  async function loadAvailablePlans() {
    try {
      const res = await api('/admin-dashboard/plans');
      setAvailablePlans(res.data);
    } catch (err) {
      console.log('Available plans fetch failed', err);
    }
  }

  async function purchasePlan(planId, mode) {
    try {
      const res = await api('/users/purchase-plan', {
        method: 'POST',
        body: JSON.stringify({ planId, activationMode: mode })
      });
      Alert.alert('Plan Purchase', 'Purchase successful!');
      loadMe();
      loadUserPlans();
    } catch (err) {
      Alert.alert('Plan Purchase', err.message);
    }
  }

  async function submitProfileUpdate() {
    try {
      const res = await api('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileEdit)
      });
      Alert.alert('Profile', 'Profile updated successfully!');
      loadMe();
    } catch (err) {
      Alert.alert('Profile', err.message);
    }
  }

  async function addAddress() {
    if (!newAddress.address) return;
    try {
      const updated = [...savedAddresses, newAddress];
      await api('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ savedAddresses: updated })
      });
      setSavedAddresses(updated);
      setNewAddress({ label: 'Home', address: '' });
      Alert.alert('Addresses', 'Saved address added!');
    } catch (err) {
      Alert.alert('Addresses', err.message);
    }
  }

  async function removeAddress(index) {
    try {
      const updated = savedAddresses.filter((_, i) => i !== index);
      await api('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ savedAddresses: updated })
      });
      setSavedAddresses(updated);
      Alert.alert('Addresses', 'Saved address removed!');
    } catch (err) {
      Alert.alert('Addresses', err.message);
    }
  }

  async function addContact() {
    if (!newContact.name || !newContact.mobile) return;
    try {
      const updated = [...emergencyContacts, newContact];
      await api('/users/emergency-contacts', {
        method: 'POST',
        body: JSON.stringify({ contacts: updated })
      });
      setEmergencyContacts(updated);
      setNewContact({ name: '', relation: '', mobile: '', email: '' });
      Alert.alert('Contacts', 'Emergency contact added!');
    } catch (err) {
      Alert.alert('Contacts', err.message);
    }
  }

  async function removeContact(index) {
    try {
      const updated = emergencyContacts.filter((_, i) => i !== index);
      await api('/users/emergency-contacts', {
        method: 'POST',
        body: JSON.stringify({ contacts: updated })
      });
      setEmergencyContacts(updated);
      Alert.alert('Contacts', 'Emergency contact removed!');
    } catch (err) {
      Alert.alert('Contacts', err.message);
    }
  }

  async function savePreferences() {
    try {
      await api('/users/preferences', {
        method: 'PATCH',
        body: JSON.stringify(preferences)
      });
      Alert.alert('Preferences', 'Search preferences updated!');
    } catch (err) {
      Alert.alert('Preferences', err.message);
    }
  }

  async function toggleBlockOwner(ownerId, isBlocked) {
    try {
      const action = isBlocked ? 'unblock' : 'block';
      await api('/users/blocks', {
        method: 'POST',
        body: JSON.stringify({ ownerId, action })
      });
      setBlockedOwners(isBlocked ? blockedOwners.filter(id => id !== ownerId) : [...blockedOwners, ownerId]);
      Alert.alert('Owners Block', `Owner successfully ${action}ed!`);
    } catch (err) {
      Alert.alert('Owners Block', err.message);
    }
  }

  async function toggleFavouriteOwner(ownerId, isFav) {
    try {
      const action = isFav ? 'remove' : 'add';
      await api('/users/favourites', {
        method: 'POST',
        body: JSON.stringify({ ownerId, action })
      });
      setFavouriteOwners(isFav ? favouriteOwners.filter(id => id !== ownerId) : [...favouriteOwners, ownerId]);
      Alert.alert('Owners Favourite', `Owner ${action === 'add' ? 'added to' : 'removed from'} favourites!`);
    } catch (err) {
      Alert.alert('Owners Favourite', err.message);
    }
  }

  async function submitDocumentUpdateRequest() {
    try {
      await api('/users/document-update-request', {
        method: 'POST',
        body: JSON.stringify(documentRequest)
      });
      Alert.alert('Documents', 'Update request submitted to Admin!');
      loadMe();
    } catch (err) {
      Alert.alert('Documents', err.message);
    }
  }

  if (!user && introStep === 'splash') {
    return (
      <SafeAreaView style={styles.splash}>
        <Video
          source={splashVideo}
          style={styles.splashVideo}
          resizeMode="cover"
          repeat={false}
          muted={false}
          paused={false}
          ignoreSilentSwitch="ignore"
          onEnd={() => setIntroStep('language')}
        />
      </SafeAreaView>
    );
  }

  if (!user && introStep === 'language') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.auth}>
          <Image source={logo} style={styles.logo} />
          <Text style={styles.brand}>Choose Language</Text>
          <Text style={styles.sub}>App copy abhi English/Hindi mix me hai. Future languages ready hain.</Text>
          <Segment value={language} onChange={setLanguage} items={['English', 'Hindi']} />
          <Button label="Continue" onPress={() => setIntroStep('welcome')} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!user && introStep === 'welcome') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.auth}>
          <Image source={logo} style={styles.logo} />
          <Text style={styles.brand}>BullCars</Text>
          <Text style={styles.sub}>Self Drive ERP, Cab Marketplace, Ride Share, Reviews, Referral Economy.</Text>
          <Button label="Register" onPress={() => { setMode('register'); setIntroStep('auth'); }} />
          <Button label="Login" variant="secondary" onPress={() => { setMode('login'); setIntroStep('auth'); }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.auth}>
          <Image source={logo} style={styles.logo} />
          <Text style={styles.brand}>BullCars</Text>
          <Text style={styles.sub}>{language} | Mobility ERP + Marketplace</Text>
          <Segment value={mode} onChange={(value) => { setMode(value); setAwaitingEmailOtp(false); setEmailOtp(''); }} items={['login', 'register']} />
          {mode === 'register' && <Field placeholder="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />}
          <Field placeholder={mode === 'register' ? 'Mobile' : 'Mobile or email'} value={form.mobile} onChangeText={(mobile) => setForm({ ...form, mobile })} />
          {mode === 'register' && <Field placeholder="Email" value={form.email} onChangeText={(email) => setForm({ ...form, email })} />}
          <Field secureTextEntry placeholder="Password" value={form.password} onChangeText={(password) => setForm({ ...form, password })} />
          {mode === 'register' && (
            <>
              <Text style={styles.sectionLabel}>Who are you?</Text>
              <Segment value={form.accountType} onChange={(accountType) => setForm({ ...form, accountType })} items={['personal', 'business']} />
              <Field placeholder="Referral code optional" value={form.referredBy} onChangeText={(referredBy) => setForm({ ...form, referredBy })} />
            </>
          )}
          {awaitingEmailOtp && (
            <>
              <Text style={styles.sectionLabel}>Email OTP</Text>
              <Field placeholder="Enter email OTP" value={emailOtp} keyboardType="number-pad" onChangeText={setEmailOtp} />
              <Button label="Verify email" onPress={verifyEmailOtp} disabled={!emailOtp} />
              <Button label="Resend OTP" variant="secondary" onPress={resendEmailOtp} />
            </>
          )}
          {mode === 'login' && showLoginKyc && (
            <>
              <Text style={styles.sectionLabel}>Business KYC</Text>
              <Segment value={loginKyc.kycIdType} onChange={(kycIdType) => setLoginKyc({ ...loginKyc, kycIdType })} items={kycIdTypes} />
              <Field placeholder="Government ID number" value={loginKyc.kycIdNumber} onChangeText={(kycIdNumber) => setLoginKyc({ ...loginKyc, kycIdNumber })} />
              <Field placeholder="Front image URL" value={loginKyc.kycFrontImage} onChangeText={(kycFrontImage) => setLoginKyc({ ...loginKyc, kycFrontImage })} />
              <Field placeholder="Back image URL" value={loginKyc.kycBackImage} onChangeText={(kycBackImage) => setLoginKyc({ ...loginKyc, kycBackImage })} />
              <Button label="Submit KYC" onPress={submitLoginKyc} />
            </>
          )}
          {!awaitingEmailOtp && <Button label={mode === 'login' ? 'Login' : 'Create account'} onPress={authenticate} />}
          <Button label="Back to welcome" variant="secondary" onPress={() => setIntroStep('welcome')} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Image source={logo} style={styles.headerLogo} />
        <View style={styles.headerText}>
          <Text style={styles.title}>BullCars</Text>
          <Text style={styles.caption}>{user.name} ({appMode === 'customer' ? 'Customer Mode' : 'Business Mode'})</Text>
        </View>
        {(user.role === 'business_owner' || user.role === 'partner') && (
          <Pressable
            style={{ padding: 6, backgroundColor: colors.red, borderRadius: 4 }}
            onPress={() => {
              const nextMode = appMode === 'customer' ? 'business' : 'customer';
              setAppMode(nextMode);
              setTab(nextMode === 'customer' ? 'market' : 'business_dashboard');
            }}
          >
            <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>
              {appMode === 'customer' ? 'Business Mode' : 'Customer Mode'}
            </Text>
          </Pressable>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsInner}>
        {tabs.map((item) => (
          <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}>
            <Text style={[styles.tabText, tab === item && styles.tabTextActive]} numberOfLines={1}>{tabLabels[item] || item.replaceAll('_', ' ')}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        {tab === 'market' && (
          <>
            <Panel title="Find Vehicles">
              <Field placeholder="Search district" value={district} onChangeText={setDistrict} />
              <Button label="Search vehicles" onPress={searchVehicles} />
            </Panel>
            {vehicles.map((vehicle) => <VehicleCard key={vehicle._id} vehicle={vehicle} onBook={() => createBooking(vehicle)} />)}
            {!vehicles.length && <Text style={styles.empty}>Approved vehicles yahan dikhenge.</Text>}
          </>
        )}
        {tab === 'booking' && <BookingList items={bookings} reload={loadBookings} onSelect={setSelectedBooking} selectedBooking={selectedBooking} />}
        {tab === 'cab offers' && <TransportRequestScreen user={user} />}
        {tab === 'ride_share' && <RideShareScreen user={user} />}
        {tab === 'sales' && <SaleListingScreen user={user} />}
        {tab === 'ops' && <OperationsScreen selectedBooking={selectedBooking} />}
        {tab === 'features' && <FeatureStoreScreen user={user} reloadUser={loadMe} />}
        {tab === 'money' && <MoneyScreen user={user} selectedBooking={selectedBooking} />}
        {tab === 'trust' && <TrustScreen user={user} selectedBooking={selectedBooking} />}
        {tab === 'reviews' && <ReviewScreen user={user} />}
        {tab === 'crm' && <CrmScreen />}
        {tab === 'disputes' && <DisputeScreen selectedBooking={selectedBooking} />}
        {tab === 'admin' && <AdminScreen />}
        {tab === 'admin money' && <AdminMoneyScreen />}
        {tab === 'admin trust' && <AdminTrustScreen />}
        {tab === 'business_dashboard' && (
          <>
            <Panel title="Fleet Summary">
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>Total Cars</Text>
                  <Text style={styles.metricLabel}>8</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>Booked</Text>
                  <Text style={styles.metricLabel}>5</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>Available</Text>
                  <Text style={styles.metricLabel}>3</Text>
                </View>
              </View>
            </Panel>

            <Panel title="Revenue Summary">
              <MiniRow title="Self Drive" value="Rs 45,000" />
              <MiniRow title="Ride Share" value="Rs 18,000" />
              <MiniRow title="Cab Booking" value="Rs 32,000" />
              <MiniRow title="Total Income" value="Rs 95,000" />
            </Panel>

            <Panel title="Vehicle Utilization">
              <View style={styles.scoreBox}>
                <Text style={styles.score}>57%</Text>
                <Text style={styles.caption}>365 Days: 210 Booked / 155 Free</Text>
              </View>
            </Panel>

            <Panel title="Upcoming Maintenance Alerts">
              <MiniRow title="Next Service (HR26AB1234)" value="Due in 5 days" />
              <MiniRow title="Insurance Expiry (HR26CD5678)" value="Expires 2026-08-10" />
            </Panel>
          </>
        )}

        {tab === 'fleet' && (
          <Panel title="My Fleet Manager">
            <Text style={styles.caption}>Edit configurations and service modules for your vehicles.</Text>
            {myBusinesses.map(bus => (
              <View key={bus._id} style={{ marginVertical: 12, borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 }}>
                <Text style={styles.miniTitle}>Business Name: {bus.businessName}</Text>
                <Text style={styles.caption}>Module Enablements: Self Drive, Ride Share, Cab</Text>
                
                <View style={{ marginVertical: 12, padding: 12, backgroundColor: colors.panel, borderRadius: 6, borderLeftWidth: 3, borderLeftColor: colors.red }}>
                  <Text style={styles.miniTitle}>Vehicle: HR26AB1234</Text>
                  <Text style={styles.caption}>Self Drive settings</Text>
                  <Field placeholder="Price/Day" value="2500" />
                  <Field placeholder="Security Deposit" value="5000" />
                  <Field placeholder="Included KM" value="150" />
                  <Button label="Update Settings" small onPress={() => Alert.alert('Fleet', 'Vehicle settings updated!')} />
                </View>
              </View>
            ))}
            {!myBusinesses.length && <Text style={styles.empty}>Register business and add vehicles to manage fleet.</Text>}
          </Panel>
        )}

        {tab === 'analytics' && (
          <>
            <Panel title="Vehicle Conversion Performance">
              <MiniRow title="Total Impressions/Views" value="1,245 views" />
              <MiniRow title="Wishlist Saves Count" value="38 times" />
              <MiniRow title="Conversion Rate" value="3.05%" />
              <MiniRow title="Average Rating" value="4.8/5" />
            </Panel>

            <Panel title="Earnings Trend simulation">
              <Text style={styles.caption}>Daily / Weekly / Monthly progression curves are healthy.</Text>
            </Panel>
          </>
        )}

        {tab === 'drivers' && (
          <Panel title="Drivers Allocation Logs">
            <View style={{ marginVertical: 12 }}>
              <Text style={styles.miniTitle}>Assign Driver to Cab</Text>
              <Field placeholder="Driver name" />
              <Field placeholder="Driver DL number" />
              <Field placeholder="Mobile" />
              <Button label="Register & Link Driver" onPress={() => Alert.alert('Drivers', 'Driver linked to HR26AB1234')} />
            </View>
            <Panel title="Driver History log">
              <MiniRow title="Driver: Rahul Sharma" value="Assigned: 2026-06-01 to Present" />
              <MiniRow title="Driver: Amit Kumar" value="Assigned: 2026-05-10 to 2026-05-30" />
            </Panel>
          </Panel>
        )}

        {tab === 'partner' && (
          <Panel title="Become Partner">
            <Segment value={partnerType} onChange={setPartnerType} items={['vehicle_partner', 'driver_partner', 'vehicle_driver_partner']} />
            <Button label="Apply" onPress={applyPartner} />
          </Panel>
        )}
        {tab === 'business' && (
          <>
            <Panel title="Register Business">
              <Field placeholder="Business name" value={business.businessName} onChangeText={(businessName) => setBusiness({ ...business, businessName })} />
              <Field placeholder="Owner name" value={business.ownerName} onChangeText={(ownerName) => setBusiness({ ...business, ownerName })} />
              <Field placeholder="Mobile" value={business.mobile} onChangeText={(mobile) => setBusiness({ ...business, mobile })} />
              <Text style={styles.sectionLabel}>Business type</Text>
              <Segment value={business.businessType} onChange={(businessType) => setBusiness({ ...business, businessType })} items={['self_drive', 'cab', 'ride_share', 'transport', 'car_sell']} />
              <Text style={styles.sectionLabel}>KYC</Text>
              <Segment value={business.kycConsent ? 'yes' : 'no'} onChange={(value) => setBusiness({ ...business, kycConsent: value === 'yes' })} items={['yes', 'no']} />
              {business.kycConsent && (
                <>
                  <Segment value={business.kycIdType} onChange={(kycIdType) => setBusiness({ ...business, kycIdType })} items={kycIdTypes} />
                  <Field placeholder="Government ID number" value={business.kycIdNumber} onChangeText={(kycIdNumber) => setBusiness({ ...business, kycIdNumber })} />
                  <Field placeholder="Front image URL" value={business.kycFrontImage} onChangeText={(kycFrontImage) => setBusiness({ ...business, kycFrontImage })} />
                  <Field placeholder="Back image URL" value={business.kycBackImage} onChangeText={(kycBackImage) => setBusiness({ ...business, kycBackImage })} />
                </>
              )}
              <Field placeholder="District" value={business.district} onChangeText={(value) => setBusiness({ ...business, district: value })} />
              <Field placeholder="City" value={business.city} onChangeText={(city) => setBusiness({ ...business, city })} />
              <Button label="Submit for approval" onPress={submitBusiness} disabled={!business.businessName || !business.ownerName || !business.mobile || !business.district || !business.city || (business.kycConsent && (!business.kycIdNumber || !business.kycFrontImage || !business.kycBackImage))} />
            </Panel>

            <Panel title="My Businesses">
              <Button label="Refresh businesses" onPress={loadMyBusinesses} />
              {myBusinesses.map((item) => (
                <View key={item._id} style={styles.offerBox}>
                  <Text style={styles.miniTitle}>{item.businessName}</Text>
                  <Text style={styles.caption}>{item.businessType} - {item.approvalStatus} - KYC {item.kycStatus}</Text>
                  <Text style={styles.rowText}>Limit: {item.vehicleLimit || 0} vehicles | {item.city || '-'}, {item.district || '-'}</Text>
                  <Button label={item.approvalStatus === 'approved' ? 'Use for vehicle' : 'Waiting approval'} small onPress={() => setVehicleForm({ ...vehicleForm, businessId: item._id, serviceType: item.businessType === 'car_sell' ? vehicleForm.serviceType : item.businessType })} disabled={item.approvalStatus !== 'approved'} />
                </View>
              ))}
              {!myBusinesses.length && <Text style={styles.empty}>Approved business load karke vehicle register karein.</Text>}
            </Panel>

            <Panel title="Register Vehicle">
              <Field placeholder="Business ID" value={vehicleForm.businessId} onChangeText={(businessId) => setVehicleForm({ ...vehicleForm, businessId })} />
              <Segment value={vehicleForm.vehicleType} onChange={(vehicleType) => setVehicleForm({ ...vehicleForm, vehicleType })} items={['car', 'bike', 'taxi', 'truck', 'tempo', 'bus', 'traveller']} />
              <Segment value={vehicleForm.serviceType} onChange={(serviceType) => setVehicleForm({ ...vehicleForm, serviceType })} items={['self_drive', 'cab', 'ride_share', 'transport']} />
              <Field placeholder="Brand" value={vehicleForm.brand} onChangeText={(brand) => setVehicleForm({ ...vehicleForm, brand })} />
              <Field placeholder="Model" value={vehicleForm.model} onChangeText={(model) => setVehicleForm({ ...vehicleForm, model })} />
              <Field placeholder="Variant" value={vehicleForm.variant} onChangeText={(variant) => setVehicleForm({ ...vehicleForm, variant })} />
              <Segment value={vehicleForm.fuelType} onChange={(fuelType) => setVehicleForm({ ...vehicleForm, fuelType })} items={['petrol', 'diesel', 'cng', 'electric', 'hybrid']} />
              <Segment value={vehicleForm.transmission} onChange={(transmission) => setVehicleForm({ ...vehicleForm, transmission })} items={['manual', 'automatic']} />
              <Field placeholder="Registration number" value={vehicleForm.registrationNumber} onChangeText={(registrationNumber) => setVehicleForm({ ...vehicleForm, registrationNumber })} />
              <Field placeholder="Car image URL" value={vehicleForm.imageUrl} onChangeText={(imageUrl) => setVehicleForm({ ...vehicleForm, imageUrl })} />
              <Field placeholder="RC image URL" value={vehicleForm.rcImage} onChangeText={(rcImage) => setVehicleForm({ ...vehicleForm, rcImage })} />
              <Text style={styles.sectionLabel}>Insurance</Text>
              <Segment value={vehicleForm.hasInsurance ? 'yes' : 'no'} onChange={(value) => setVehicleForm({ ...vehicleForm, hasInsurance: value === 'yes' })} items={['yes', 'no']} />
              {vehicleForm.hasInsurance && (
                <>
                  <Field placeholder="Insurance image URL" value={vehicleForm.insuranceImage} onChangeText={(insuranceImage) => setVehicleForm({ ...vehicleForm, insuranceImage })} />
                  <Field placeholder="Insurance valid till YYYY-MM-DD" value={vehicleForm.insuranceValidTill} onChangeText={(insuranceValidTill) => setVehicleForm({ ...vehicleForm, insuranceValidTill })} />
                </>
              )}
              <Text style={styles.sectionLabel}>Yellow number plate</Text>
              <Segment value={vehicleForm.hasYellowNumberPlate ? 'yes' : 'no'} onChange={(value) => setVehicleForm({ ...vehicleForm, hasYellowNumberPlate: value === 'yes' })} items={['yes', 'no']} />
              {vehicleForm.hasYellowNumberPlate && (
                <>
                  <Text style={styles.sectionLabel}>Permit</Text>
                  <Segment value={vehicleForm.hasPermit ? 'yes' : 'no'} onChange={(value) => setVehicleForm({ ...vehicleForm, hasPermit: value === 'yes' })} items={['yes', 'no']} />
                </>
              )}
              {vehicleForm.hasPermit && (
                <>
                  <Field placeholder="Permit image URL" value={vehicleForm.permitImage} onChangeText={(permitImage) => setVehicleForm({ ...vehicleForm, permitImage })} />
                  <Field placeholder="Permit states comma separated" value={vehicleForm.permitStates} onChangeText={(permitStates) => setVehicleForm({ ...vehicleForm, permitStates })} />
                  <Field placeholder="Permit valid till YYYY-MM-DD" value={vehicleForm.permitValidTill} onChangeText={(permitValidTill) => setVehicleForm({ ...vehicleForm, permitValidTill })} />
                </>
              )}
              <Field placeholder="Gadi kis ke naam pe hai" value={vehicleForm.registeredOwnerName} onChangeText={(registeredOwnerName) => setVehicleForm({ ...vehicleForm, registeredOwnerName })} />
              <Segment value={vehicleForm.ownerRelation} onChange={(ownerRelation) => setVehicleForm({ ...vehicleForm, ownerRelation })} items={['self', 'other']} />
              {vehicleForm.ownerRelation === 'other' && (
                <>
                  <Field placeholder="Owner email" value={vehicleForm.ownerContactEmail} onChangeText={(ownerContactEmail) => setVehicleForm({ ...vehicleForm, ownerContactEmail })} />
                  <Field placeholder="Owner mobile" value={vehicleForm.ownerContactMobile} onChangeText={(ownerContactMobile) => setVehicleForm({ ...vehicleForm, ownerContactMobile })} />
                </>
              )}
              <Text style={styles.sectionLabel}>Car features</Text>
              <Segment value={vehicleForm.ac ? 'ac_yes' : 'ac_no'} onChange={(value) => setVehicleForm({ ...vehicleForm, ac: value === 'ac_yes' })} items={['ac_yes', 'ac_no']} />
              <Segment value={vehicleForm.alloyWheels ? 'alloy_yes' : 'alloy_no'} onChange={(value) => setVehicleForm({ ...vehicleForm, alloyWheels: value === 'alloy_yes' })} items={['alloy_yes', 'alloy_no']} />
              <Segment value={vehicleForm.bassTube ? 'bass_yes' : 'bass_no'} onChange={(value) => setVehicleForm({ ...vehicleForm, bassTube: value === 'bass_yes' })} items={['bass_yes', 'bass_no']} />
              <Segment value={vehicleForm.screen ? 'screen_yes' : 'screen_no'} onChange={(value) => setVehicleForm({ ...vehicleForm, screen: value === 'screen_yes' })} items={['screen_yes', 'screen_no']} />
              <Segment value={vehicleForm.sunroof ? 'sunroof_yes' : 'sunroof_no'} onChange={(value) => setVehicleForm({ ...vehicleForm, sunroof: value === 'sunroof_yes' })} items={['sunroof_yes', 'sunroof_no']} />
              <Button label="Submit vehicle for approval" onPress={registerVehicle} disabled={!vehicleForm.businessId || !vehicleForm.brand || !vehicleForm.model || !vehicleForm.variant || !vehicleForm.registrationNumber || !vehicleForm.imageUrl || !vehicleForm.rcImage || !vehicleForm.registeredOwnerName} />
            </Panel>
          </>
        )}
        {tab === 'profile' && (
          <Profile
            user={user}
            onLogout={async () => { await clearTokens(); setUser(null); }}
            profileEdit={profileEdit}
            setProfileEdit={setProfileEdit}
            submitProfileUpdate={submitProfileUpdate}
            savedAddresses={savedAddresses}
            newAddress={newAddress}
            setNewAddress={setNewAddress}
            addAddress={addAddress}
            removeAddress={removeAddress}
            emergencyContacts={emergencyContacts}
            newContact={newContact}
            setNewContact={setNewContact}
            addContact={addContact}
            removeContact={removeContact}
            preferences={preferences}
            setPreferences={setPreferences}
            savePreferences={savePreferences}
            blockedOwners={blockedOwners}
            toggleBlockOwner={toggleBlockOwner}
            availablePlans={availablePlans}
            activePlans={activePlans}
            purchasePlan={purchasePlan}
            documentRequest={documentRequest}
            setDocumentRequest={setDocumentRequest}
            submitDocumentUpdateRequest={submitDocumentUpdateRequest}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function OperationsScreen({ selectedBooking }) {
  const [journeyId, setJourneyId] = useState('');
  const [inspectionId, setInspectionId] = useState('');
  const [damageId, setDamageId] = useState('');
  const [agreementId, setAgreementId] = useState('');
  const [journey, setJourney] = useState({ startOdometer: '', startFuelLevel: '', endOdometer: '', endFuelLevel: '', otp: '', mediaUrl: '', latitude: '', longitude: '', speed: '', heading: '', distanceTravelled: '', accessoryNote: '' });
  const [inspection, setInspection] = useState({ inspectionType: 'after_return', result: 'pass', checklist: 'Exterior ok, Interior ok, Dashboard ok, Accessories ok', mediaUrl: '', rejectReason: '' });
  const [damage, setDamage] = useState({ category: 'minor', title: '', estimatedCost: '', finalCost: '', proofUrl: '' });
  const [template, setTemplate] = useState({ templateName: '', serviceType: 'self_drive', agreementContent: 'Booking {{bookingId}} vehicle {{vehicleNumber}} customer {{customerName}} owner {{ownerName}} amount {{rentAmount}} terms {{terms}}' });

  async function call(label, path, body, method = 'POST') {
    try {
      const res = await api(path, { method, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) });
      Alert.alert(label, res.message);
      return res.data;
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Request failed');
      return null;
    }
  }

  async function requestStart() {
    const data = await call('Journey', '/journey/start/request', {
      bookingId: selectedBooking?._id,
      startOdometer: Number(journey.startOdometer || 0),
      startFuelLevel: Number(journey.startFuelLevel || 0),
      startImages: journey.mediaUrl ? [journey.mediaUrl] : [],
      odometerImages: journey.mediaUrl ? [journey.mediaUrl] : [],
      fuelImages: journey.mediaUrl ? [journey.mediaUrl] : [],
      accessoriesChecklist: { remarks: journey.accessoryNote }
    });
    if (data?._id) setJourneyId(data._id);
  }

  async function createInspection() {
    const data = await call('Inspection', '/inspections', { journeyId, inspectionType: inspection.inspectionType });
    if (data?._id) setInspectionId(data._id);
  }

  async function createDamage() {
    const data = await call('Damage', '/damages', {
      journeyId,
      category: damage.category,
      title: damage.title,
      estimatedCost: Number(damage.estimatedCost || 0),
      finalCost: Number(damage.finalCost || 0)
    });
    if (data?._id) setDamageId(data._id);
  }

  async function generateAgreement() {
    const data = await call('Agreement', '/agreements/generate', { bookingId: selectedBooking?._id, terms: 'Standard BullCars terms' });
    if (data?._id) setAgreementId(data._id);
  }

  return (
    <>
      <SelectedBooking booking={selectedBooking} />
      <Panel title="Journey Management">
        <Field placeholder="Journey ID" value={journeyId} onChangeText={setJourneyId} />
        <View style={styles.grid2}>
          <Field placeholder="Start KM" keyboardType="numeric" value={journey.startOdometer} onChangeText={(value) => setJourney({ ...journey, startOdometer: value })} />
          <Field placeholder="Start fuel" keyboardType="numeric" value={journey.startFuelLevel} onChangeText={(value) => setJourney({ ...journey, startFuelLevel: value })} />
        </View>
        <Button label="Customer Request Journey Start" onPress={requestStart} disabled={!selectedBooking?._id} />
        <Button label="Owner Approve Start Journey" variant="secondary" onPress={() => call('Journey', '/journey/start/confirm', { journeyId, ownerStartSignature: 'owner approved' })} disabled={!journeyId} />
        
        <Field placeholder="Agreement OTP" value={journey.otp} onChangeText={(otp) => setJourney({ ...journey, otp })} />
        <View style={styles.row}>
          <Button label="Send Agreement OTP" small onPress={() => call('Agreement OTP', `/agreements/${agreementId}/send-otp`, {})} disabled={!agreementId} />
          <Button label="Verify OTP & Sign" small variant="secondary" onPress={() => call('Agreement OTP', `/agreements/${agreementId}/verify-otp-and-sign`, { otp: journey.otp, customerSignature: 'Signed' })} disabled={!agreementId || !journey.otp} />
        </View>
        
        <Field placeholder="Media URL" value={journey.mediaUrl} onChangeText={(mediaUrl) => setJourney({ ...journey, mediaUrl })} />
        <Field placeholder="Accessories checklist remarks" value={journey.accessoryNote} onChangeText={(accessoryNote) => setJourney({ ...journey, accessoryNote })} />
        <View style={styles.row}>
          <Button label="Start image" small onPress={() => call('Journey', `/journeys/${journeyId}/start-images`, { urls: [journey.mediaUrl] }, 'PATCH')} disabled={!journeyId || !journey.mediaUrl} />
          <Button label="End image" small onPress={() => call('Journey', `/journeys/${journeyId}/end-images`, { urls: [journey.mediaUrl] }, 'PATCH')} disabled={!journeyId || !journey.mediaUrl} />
        </View>
        <View style={styles.grid2}>
          <Field placeholder="Latitude" keyboardType="numeric" value={journey.latitude} onChangeText={(latitude) => setJourney({ ...journey, latitude })} />
          <Field placeholder="Longitude" keyboardType="numeric" value={journey.longitude} onChangeText={(longitude) => setJourney({ ...journey, longitude })} />
        </View>
        <View style={styles.row}>
          <Button label="Store Location" small onPress={() => call('Tracking', `/journeys/${journeyId}/location`, { latitude: Number(journey.latitude || 0), longitude: Number(journey.longitude || 0), speed: Number(journey.speed || 0), heading: Number(journey.heading || 0), distanceTravelled: Number(journey.distanceTravelled || 0), source: 'customer_app_gps' })} disabled={!journeyId || !journey.latitude || !journey.longitude} />
          <Button label="Route History" small variant="secondary" onPress={() => call('Tracking', `/journeys/${journeyId}/location`, {}, 'GET')} disabled={!journeyId} />
        </View>
        <View style={styles.grid2}>
          <Field placeholder="End KM" keyboardType="numeric" value={journey.endOdometer} onChangeText={(value) => setJourney({ ...journey, endOdometer: value })} />
          <Field placeholder="End fuel" keyboardType="numeric" value={journey.endFuelLevel} onChangeText={(value) => setJourney({ ...journey, endFuelLevel: value })} />
        </View>
        <Button label="Customer Request Journey End" onPress={() => call('Journey', '/journey/end/request', { journeyId, endOdometer: Number(journey.endOdometer || 0), endFuelLevel: Number(journey.endFuelLevel || 0), endImages: journey.mediaUrl ? [journey.mediaUrl] : [], odometerImages: journey.mediaUrl ? [journey.mediaUrl] : [], fuelImages: journey.mediaUrl ? [journey.mediaUrl] : [] })} disabled={!journeyId} />
        <Button label="Owner Approve Journey End" variant="secondary" onPress={() => call('Journey', '/journey/end/confirm', { journeyId })} disabled={!journeyId} />
      </Panel>
      <Panel title="Inspection">
        <Field placeholder="Inspection ID" value={inspectionId} onChangeText={setInspectionId} />
        <Segment value={inspection.inspectionType} onChange={(inspectionType) => setInspection({ ...inspection, inspectionType })} items={['before_delivery', 'after_return']} />
        <Button label="Create Inspection" onPress={createInspection} disabled={!journeyId} />
        <Field placeholder="Checklist remarks" value={inspection.checklist} onChangeText={(checklist) => setInspection({ ...inspection, checklist })} />
        <Button label="Update Checklist" onPress={() => call('Inspection', `/inspections/${inspectionId}/checklist`, { checklist: { remarks: inspection.checklist } }, 'PATCH')} disabled={!inspectionId} />
        <Segment value={inspection.result} onChange={(result) => setInspection({ ...inspection, result })} items={['pass', 'fail', 'damage_found']} />
        <Button label="Submit Inspection" onPress={() => call('Inspection', `/inspections/${inspectionId}/submit`, { result: inspection.result })} disabled={!inspectionId} />
        <Button label="Customer Accept Inspection" variant="secondary" onPress={() => call('Inspection', '/inspection/customer/accept', { inspectionId })} disabled={!inspectionId} />
        <Field placeholder="Reject reason" value={inspection.rejectReason} onChangeText={(rejectReason) => setInspection({ ...inspection, rejectReason })} />
        <Button label="Customer Reject Inspection" onPress={() => call('Inspection', '/inspection/customer/reject', { inspectionId, remarks: inspection.rejectReason, images: inspection.mediaUrl ? [inspection.mediaUrl] : [] })} disabled={!inspectionId} />
      </Panel>
      <Panel title="Damage & Agreement">
        <Field placeholder="Damage ID" value={damageId} onChangeText={setDamageId} />
        <Segment value={damage.category} onChange={(category) => setDamage({ ...damage, category })} items={['minor', 'medium', 'major', 'total_loss']} />
        <Field placeholder="Damage title" value={damage.title} onChangeText={(title) => setDamage({ ...damage, title })} />
        <View style={styles.grid2}>
          <Field placeholder="Estimated" keyboardType="numeric" value={damage.estimatedCost} onChangeText={(estimatedCost) => setDamage({ ...damage, estimatedCost })} />
          <Field placeholder="Final" keyboardType="numeric" value={damage.finalCost} onChangeText={(finalCost) => setDamage({ ...damage, finalCost })} />
        </View>
        <Button label="Create Damage Report" onPress={createDamage} disabled={!journeyId || !damage.title} />
        <View style={styles.row}>
          <Button label="Accept" small onPress={() => call('Damage', `/damages/${damageId}/customer/accept`, {})} disabled={!damageId} />
          <Button label="Reject" small variant="secondary" onPress={() => call('Damage', `/damages/${damageId}/customer/reject`, {})} disabled={!damageId} />
        </View>
        <Field placeholder="Agreement template name" value={template.templateName} onChangeText={(templateName) => setTemplate({ ...template, templateName })} />
        <Button label="Create Template" onPress={() => call('Agreement', '/agreements/templates', { ...template, dynamicVariables: ['customerName', 'ownerName', 'vehicleNumber', 'bookingId', 'pickupDate', 'returnDate', 'securityDeposit', 'rentAmount', 'terms'], status: 'active' })} disabled={!template.templateName} />
        <Field placeholder="Agreement ID" value={agreementId} onChangeText={setAgreementId} />
        <Button label="Generate Agreement" onPress={generateAgreement} disabled={!selectedBooking?._id} />
        <Button label="Sign Agreement" variant="secondary" onPress={() => call('Agreement', `/agreements/${agreementId}/sign`, { customerSignature: 'signed in app' })} disabled={!agreementId} />
      </Panel>
    </>
  );
}

function AdminScreen() {
  const [section, setSection] = useState('stats'); // stats, users, partners, businesses, vehicles, bookings, verification_queue, plans_builder, coupons_builder, popup_campaigns, recs_engine, system_health, audit_logs
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  // Forms
  const [planForm, setPlanForm] = useState({ planName: '', module: 'self_drive', vehicleLimit: '10', bookingLimit: '100', referralRequired: '100', price: '999', activationMode: 'referral' });
  const [couponForm, setCouponForm] = useState({ code: '', couponType: 'festival_campaign', discountType: 'percentage', value: '20' });
  const [popupForm, setPopupForm] = useState({ title: '', description: '', ctaButtonText: 'Book Now', ctaLink: '' });
  const [overrideForm, setOverrideForm] = useState({ targetId: '', actionType: 'booking', status: 'confirmed', points: '50', reason: '' });
  const [otpBypass, setOtpBypass] = useState(false);

  useEffect(() => {
    load('stats');
  }, []);

  async function load(type = section) {
    setSection(type);
    setLoading(true);
    try {
      if (type === 'stats') {
        const res = await api('/admin-dashboard/stats');
        setStats(res.data);
      } else if (type === 'plans_builder') {
        const res = await api('/admin-dashboard/plans');
        setItems(res.data);
      } else if (type === 'coupons_builder') {
        const res = await api('/admin-dashboard/coupons');
        setItems(res.data);
      } else if (type === 'popup_campaigns') {
        const res = await api('/admin-dashboard/popups');
        setItems(res.data);
      } else if (type === 'recs_engine') {
        const res = await api('/admin-dashboard/recommendations');
        setItems(res.data);
      } else if (type === 'audit_logs') {
        const res = await api('/admin-dashboard/audit-logs');
        setItems(res.data);
      } else if (type === 'verification_queue') {
        const res = await api('/users');
        // Filter users who have pending document verifications
        setItems(res.data.filter(u => u.documents?.drivingLicense?.status === 'pending' || u.documents?.identityProof?.status === 'pending'));
      } else {
        const res = await api(`/admin/${type === 'bookings' ? 'bookings' : (type === 'users' ? 'users' : (type === 'partners' ? 'partners' : 'businesses'))}`);
        setItems(res.data);
      }
    } catch (error) {
      Alert.alert('Admin Console', error instanceof Error ? error.message : 'Fetch failed');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function call(label, path, body = {}, method = 'POST') {
    try {
      const res = await api(path, { method, body: JSON.stringify(body) });
      Alert.alert(label, res.message);
      load(section);
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Action failed');
    }
  }

  async function handleVerify(userId, docType, action, reason = '') {
    await call('Document Verification', '/admin-dashboard/verify-document', { userId, docType, action, rejectReason: reason }, 'POST');
  }

  async function handleCreatePlan() {
    const payload = {
      ...planForm,
      vehicleLimit: Number(planForm.vehicleLimit || 0),
      bookingLimit: Number(planForm.bookingLimit || 0),
      referralRequired: Number(planForm.referralRequired || 0),
      price: Number(planForm.price || 0)
    };
    await call('Plan Manager', '/admin-dashboard/plans', payload, 'POST');
    setPlanForm({ planName: '', module: 'self_drive', vehicleLimit: '10', bookingLimit: '100', referralRequired: '100', price: '999', activationMode: 'referral' });
  }

  async function handleCreateCoupon() {
    const payload = {
      ...couponForm,
      value: Number(couponForm.value || 0)
    };
    await call('Coupon Manager', '/admin-dashboard/coupons', payload, 'POST');
    setCouponForm({ code: '', couponType: 'festival_campaign', discountType: 'percentage', value: '20' });
  }

  async function handleCreatePopup() {
    await call('Popup Manager', '/admin-dashboard/popups', popupForm, 'POST');
    setPopupForm({ title: '', description: '', ctaButtonText: 'Book Now', ctaLink: '' });
  }

  async function handleOverride() {
    if (!overrideForm.reason) {
      Alert.alert('Validation', 'Override reason is mandatory for compliance audits.');
      return;
    }

    if (overrideForm.actionType === 'booking') {
      await call('Booking Override', '/admin-dashboard/override/booking', {
        bookingId: overrideForm.targetId,
        newStatus: overrideForm.status,
        reason: overrideForm.reason
      }, 'POST');
    } else {
      await call('Wallet Override', '/admin-dashboard/override/wallet', {
        userId: overrideForm.targetId,
        actionType: overrideForm.status === 'reset_reputation' ? 'reset_reputation' : 'add',
        points: overrideForm.status === 'add_points' ? Number(overrideForm.points || 0) : undefined,
        reason: overrideForm.reason
      }, 'POST');
    }
  }

  async function handleRecommendationAction(recId, targetId, type, action) {
    try {
      await api('/admin-dashboard/recommendations/action', {
        method: 'POST',
        body: JSON.stringify({ targetId, type, action })
      });
      Alert.alert('Recommendation Engine', `Executed: ${action}`);
      setItems(items.filter(item => item.id !== recId));
    } catch (error) {
      Alert.alert('Recommendation Action', error.message);
    }
  }

  async function handleToggleSettings(val) {
    const active = val === 'yes';
    try {
      await api('/admin-dashboard/toggle-setting', {
        method: 'POST',
        body: JSON.stringify({ key: 'otp_bypass', value: active })
      });
      setOtpBypass(active);
      Alert.alert('System Settings', `OTP Bypass configuration set to: ${val}`);
    } catch (error) {
      Alert.alert('Settings', error.message);
    }
  }

  return (
    <>
      <Panel title="Platform Admin Console">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {['stats', 'users', 'partners', 'businesses', 'vehicles', 'bookings', 'verification_queue', 'plans_builder', 'coupons_builder', 'popup_campaigns', 'recs_engine', 'system_health', 'audit_logs'].map(sec => (
            <Pressable key={sec} onPress={() => load(sec)} style={[styles.segmentBtn, section === sec && styles.segmentActive]}>
              <Text style={[styles.segmentText, section === sec && styles.segmentTextActive]}>
                {sec.replace('_', ' ').toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Button label={loading ? 'Refreshing console...' : 'Refresh'} small onPress={() => load(section)} />
      </Panel>

      {section === 'stats' && stats && (
        <>
          <Panel title="Platform Overview Metrics">
            <MiniRow title="Total Customers" value={String(stats.overview?.totalCustomers || 0)} />
            <MiniRow title="Total Business Owners" value={String(stats.overview?.totalOwners || 0)} />
            <MiniRow title="Total Vehicles Registered" value={String(stats.overview?.totalVehicles || 0)} />
            <MiniRow title="Referral Points Wallet Sum" value={`${stats.overview?.totalReferralPoints || 0} pts`} />
          </Panel>
          <Panel title="Verifications Queues">
            <MiniRow title="Pending DL verifications" value={String(stats.verifications?.pendingDl || 0)} />
            <MiniRow title="Pending ID verifications" value={String(stats.verifications?.pendingId || 0)} />
            <MiniRow title="Pending Business KYC" value={String(stats.verifications?.pendingKyc || 0)} />
          </Panel>
          <Panel title="Bookings Summary">
            <MiniRow title="Pending requests" value={String(stats.bookings?.pending || 0)} />
            <MiniRow title="Confirmed bookings" value={String(stats.bookings?.confirmed || 0)} />
            <MiniRow title="Running rides" value={String(stats.bookings?.running || 0)} />
            <MiniRow title="Completed tours" value={String(stats.bookings?.completed || 0)} />
          </Panel>
        </>
      )}

      {section === 'users' && items.map(user => (
        <View key={user._id} style={styles.card}>
          <Text style={styles.cardTitle}>{user.name}</Text>
          <Text style={styles.caption}>Mobile: {user.mobile} | Role: {user.role}</Text>
          <MiniRow title="Account Status" value={user.status} />
          <MiniRow title="Wallet Balance" value={`${user.referralPointsWallet?.availablePoints || 0} Points`} />
          <MiniRow title="Trust Score" value={`${user.reputation?.trustScore || 100}/100`} />
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <Button label={user.status === 'active' ? 'Block Account' : 'Activate'} small onPress={() => call('User Status', `/admin/users/${user._id}/${user.status === 'active' ? 'blocked' : 'active'}`, {}, 'PATCH')} />
            <Button label="Reputation Reset" small variant="secondary" onPress={() => call('Reputation Reset', '/admin-dashboard/override/wallet', { userId: user._id, actionType: 'reset_reputation', reason: 'Admin reset request' })} />
          </View>
        </View>
      ))}

      {section === 'partners' && items.map(part => (
        <View key={part._id} style={styles.card}>
          <Text style={styles.cardTitle}>Partner: {part.userId?.name || 'Applicant'}</Text>
          <Text style={styles.caption}>Type: {part.partnerType} | Status: {part.approvalStatus}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <Button label="Approve Application" small onPress={() => call('Partner Approve', `/partners/${part._id}/approval`, { approvalStatus: 'approved', vehicleAllowedLimit: 5 })} />
            <Button label="Reject Application" small variant="secondary" onPress={() => call('Partner Reject', `/partners/${part._id}/approval`, { approvalStatus: 'rejected' })} />
          </View>
        </View>
      ))}

      {section === 'businesses' && items.map(bus => (
        <View key={bus._id} style={styles.card}>
          <Text style={styles.cardTitle}>{bus.businessName}</Text>
          <Text style={styles.caption}>Type: {bus.businessType} | Status: {bus.approvalStatus}</Text>
          <MiniRow title="Government KYC" value={bus.kycStatus || 'unverified'} />
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <Button label="Approve Business" small onPress={() => call('Business Approve', `/businesses/${bus._id}/approval/approved`)} />
            <Button label="Reject Business" small variant="secondary" onPress={() => call('Business Reject', `/businesses/${bus._id}/approval/rejected`)} />
          </View>
        </View>
      ))}

      {section === 'vehicles' && items.map(vh => (
        <View key={vh._id} style={styles.card}>
          <Text style={styles.cardTitle}>{vh.brand} {vh.model}</Text>
          <Text style={styles.caption}>Reg Number: {vh.registrationNumber} | Specs: {vh.fuelType}/{vh.transmission}</Text>
          <MiniRow title="Approval Status" value={vh.adminApprovalStatus} />
          <MiniRow title="Operational Status" value={vh.status} />
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <Button label="Approve Vehicle" small onPress={() => call('Vehicle Approve', `/vehicles/${vh._id}/approval/approved`, {}, 'PATCH')} />
            <Button label="Reject Vehicle" small variant="secondary" onPress={() => call('Vehicle Reject', `/vehicles/${vh._id}/approval/rejected`, {}, 'PATCH')} />
          </View>
        </View>
      ))}

      {section === 'bookings' && items.map(bk => (
        <View key={bk._id} style={styles.card}>
          <Text style={styles.cardTitle}>Booking No: {bk.bookingNumber}</Text>
          <Text style={styles.caption}>Customer: {bk.customerId?.name} | Owner: {bk.ownerId?.name}</Text>
          <MiniRow title="Status" value={bk.status} />
          <MiniRow title="Final Amount" value={`Rs ${bk.pricing?.finalAmount || 0}`} />
        </View>
      ))}

      {section === 'verification_queue' && items.map(user => (
        <View key={user._id} style={styles.card}>
          <Text style={styles.cardTitle}>User: {user.name}</Text>
          {user.documents?.drivingLicense?.status === 'pending' && (
            <View style={{ marginVertical: 6, padding: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 6 }}>
              <Text style={styles.miniTitle}>Driving License Validation Request</Text>
              <Text style={styles.caption}>DL Number: {user.documents.drivingLicense.dlNumber}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Button label="Approve DL" small onPress={() => handleVerify(user._id, 'drivingLicense', 'approve')} />
                <Button label="Reject DL" small variant="secondary" onPress={() => handleVerify(user._id, 'drivingLicense', 'reject', 'Image is blurry')} />
              </View>
            </View>
          )}
          {user.documents?.identityProof?.status === 'pending' && (
            <View style={{ marginVertical: 6, padding: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 6 }}>
              <Text style={styles.miniTitle}>Identity Validation: {user.documents.identityProof.idType.toUpperCase()}</Text>
              <Text style={styles.caption}>ID number: {user.documents.identityProof.idNumber}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Button label="Approve ID" small onPress={() => handleVerify(user._id, 'identityProof', 'approve')} />
                <Button label="Reject ID" small variant="secondary" onPress={() => handleVerify(user._id, 'identityProof', 'reject', 'Incorrect details')} />
              </View>
            </View>
          )}
        </View>
      ))}

      {section === 'plans_builder' && (
        <>
          <Panel title="Create New Plan Slot">
            <Field placeholder="Plan Name e.g. Self Drive Basic" value={planForm.planName} onChangeText={val => setPlanForm({ ...planForm, planName: val })} />
            <Segment value={planForm.module} onChange={val => setPlanForm({ ...planForm, module: val })} items={['self_drive', 'ride_share', 'cab', 'transport']} />
            <Field placeholder="Vehicle limit e.g. 10" keyboardType="numeric" value={planForm.vehicleLimit} onChangeText={val => setPlanForm({ ...planForm, vehicleLimit: val })} />
            <Field placeholder="Booking limit e.g. 100" keyboardType="numeric" value={planForm.bookingLimit} onChangeText={val => setPlanForm({ ...planForm, bookingLimit: val })} />
            <Field placeholder="Referral points cost" keyboardType="numeric" value={planForm.referralRequired} onChangeText={val => setPlanForm({ ...planForm, referralRequired: val })} />
            <Field placeholder="Price (INR)" keyboardType="numeric" value={planForm.price} onChangeText={val => setPlanForm({ ...planForm, price: val })} />
            <Segment value={planForm.activationMode} onChange={val => setPlanForm({ ...planForm, activationMode: val })} items={['referral', 'payment', 'mixed']} />
            <Button label="Publish Subscription Plan" onPress={handleCreatePlan} disabled={!planForm.planName} />
          </Panel>
          <Panel title="Active Plans Catalog">
            {items.map(pl => (
              <View key={pl._id} style={styles.offerBox}>
                <Text style={styles.miniTitle}>{pl.planName} ({pl.module.toUpperCase()})</Text>
                <Text style={styles.caption}>Price: Rs {pl.price} | Refs: {pl.referralRequired} pts | Limit: {pl.vehicleLimit} cars</Text>
              </View>
            ))}
          </Panel>
        </>
      )}

      {section === 'coupons_builder' && (
        <>
          <Panel title="Generate Promo Coupon">
            <Field placeholder="Coupon Code e.g. SUMMER50" value={couponForm.code} onChangeText={val => setCouponForm({ ...couponForm, code: val })} />
            <Segment value={couponForm.couponType} onChange={val => setCouponForm({ ...couponForm, couponType: val })} items={['festival_campaign', 'referral', 'bonus_points', 'custom']} />
            <Segment value={couponForm.discountType} onChange={val => setCouponForm({ ...couponForm, discountType: val })} items={['percentage', 'fixed_amount']} />
            <Field placeholder="Value e.g. 20" keyboardType="numeric" value={couponForm.value} onChangeText={val => setCouponForm({ ...couponForm, value: val })} />
            <Button label="Generate Coupon" onPress={handleCreateCoupon} disabled={!couponForm.code} />
          </Panel>
          <Panel title="Coupons List">
            {items.map(cp => (
              <View key={cp._id} style={styles.offerBox}>
                <Text style={styles.miniTitle}>{cp.code} ({cp.couponType})</Text>
                <Text style={styles.caption}>Value: {cp.value} ({cp.discountType})</Text>
              </View>
            ))}
          </Panel>
        </>
      )}

      {section === 'popup_campaigns' && (
        <>
          <Panel title="Publish Alert Campaign">
            <Field placeholder="Popup Campaign Title" value={popupForm.title} onChangeText={val => setPopupForm({ ...popupForm, title: val })} />
            <Field placeholder="Description details" value={popupForm.description} onChangeText={val => setPopupForm({ ...popupForm, description: val })} />
            <Field placeholder="CTA Button Text" value={popupForm.ctaButtonText} onChangeText={val => setPopupForm({ ...popupForm, ctaButtonText: val })} />
            <Field placeholder="CTA Target Link" value={popupForm.ctaLink} onChangeText={val => setPopupForm({ ...popupForm, ctaLink: val })} />
            <Button label="Publish Campaign popup" onPress={handleCreatePopup} disabled={!popupForm.title} />
          </Panel>
          <Panel title="Popup Campaigns log">
            {items.map(pop => (
              <View key={pop._id} style={styles.offerBox}>
                <Text style={styles.miniTitle}>{pop.title}</Text>
                <Text style={styles.caption}>{pop.description} | Action: {pop.ctaButtonText}</Text>
              </View>
            ))}
          </Panel>
        </>
      )}

      {section === 'recs_engine' && (
        <>
          <Panel title="Actionable Business Engine Suggestions">
            {items.map(rec => (
              <View key={rec.id} style={[styles.card, { borderLeftWidth: 3, borderLeftColor: colors.red }]}>
                <Text style={styles.miniTitle}>{rec.type.toUpperCase()}: {rec.title}</Text>
                <Text style={styles.caption}>{rec.message}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {rec.buttons.map(btn => (
                    <Button key={btn} label={btn} small onPress={() => handleRecommendationAction(rec.id, rec.targetId, rec.type, btn)} />
                  ))}
                </View>
              </View>
            ))}
            {!items.length && <Text style={styles.empty}>All metrics looking good. No recommendations generated.</Text>}
          </Panel>
        </>
      )}

      {section === 'overrides' && (
        <Panel title="Manual Override Command Center">
          <Text style={styles.caption}>Specify action context to force status update or adjust wallet values.</Text>
          
          <Text style={styles.sectionLabel}>Action Type</Text>
          <Segment value={overrideForm.actionType} onChange={val => setOverrideForm({ ...overrideForm, actionType: val })} items={['booking', 'wallet']} />
          
          <Field placeholder="Target database ID (User / Booking ID)" value={overrideForm.targetId} onChangeText={val => setOverrideForm({ ...overrideForm, targetId: val })} />
          
          {overrideForm.actionType === 'booking' ? (
            <>
              <Text style={styles.caption}>Override Booking Status</Text>
              <Segment value={overrideForm.status} onChange={val => setOverrideForm({ ...overrideForm, status: val })} items={['confirmed', 'running', 'completed', 'cancelled']} />
            </>
          ) : (
            <>
              <Text style={styles.caption}>Action</Text>
              <Segment value={overrideForm.status} onChange={val => setOverrideForm({ ...overrideForm, status: val })} items={['add_points', 'reset_reputation']} />
              {overrideForm.status === 'add_points' && (
                <Field placeholder="Referral points to add/deduct" keyboardType="numeric" value={overrideForm.points} onChangeText={val => setOverrideForm({ ...overrideForm, points: val })} />
              )}
            </>
          )}

          <Field placeholder="Override Reason (Mandatory for audit logs)" value={overrideForm.reason} onChangeText={val => setOverrideForm({ ...overrideForm, reason: val })} />
          <Button label="Execute Manual Override" onPress={handleOverride} disabled={!overrideForm.targetId || !overrideForm.reason} />
        </Panel>
      )}

      {section === 'system_health' && (
        <>
          <Panel title="Server status indicators">
            <MiniRow title="API status" value="Healthy" />
            <MiniRow title="MongoDB connected" value="Yes" />
            <MiniRow title="OTP Bypass config state" value={otpBypass ? 'Bypassed' : 'Active'} />
          </Panel>
          <Panel title="Dynamic Developer Configurations">
            <Text style={styles.caption}>Toggle OTP bypass state for fast validation on simulator environment.</Text>
            <Segment value={otpBypass ? 'yes' : 'no'} onChange={handleToggleSettings} items={['yes', 'no']} />
          </Panel>
        </>
      )}

      {section === 'audit_logs' && items.map(log => (
        <View key={log._id} style={styles.card}>
          <Text style={styles.miniTitle}>{log.action.toUpperCase()}: {log.targetType}</Text>
          <Text style={styles.caption}>Admin: {log.adminId?.name || 'Admin'} | IP: {log.ip || '127.0.0.1'}</Text>
          <Text style={styles.rowText}>Details: {log.reason}</Text>
          <Text style={styles.caption}>Logged: {new Date(log.createdAt).toLocaleString()}</Text>
        </View>
      ))}

      {loading && <Text style={styles.empty}>Refreshing admin data queues...</Text>}
    </>
  );
}

function AdminCard({ section, item, onAction }) {
  const user = item.userId || item.ownerId || item;
  if (section === 'users') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        <Text style={styles.caption}>{item.mobile || item.email} - {item.role}</Text>
        <MiniRow title="Status" value={item.status} />
        <MiniRow title="Business KYC" value={item.businessKycStatus || 'unverified'} />
        {item.businessKycDueAt && <MiniRow title="KYC due" value={new Date(item.businessKycDueAt).toLocaleDateString()} />}
        <View style={styles.row}>
          <Button label="Activate" small onPress={() => onAction('User', `/admin/users/${item._id}/active`)} />
          <Button label="Block" small variant="secondary" onPress={() => onAction('User', `/admin/users/${item._id}/blocked`)} />
        </View>
      </View>
    );
  }
  if (section === 'partners') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{user?.name || 'Partner Application'}</Text>
        <Text style={styles.caption}>{item.partnerType} - {item.approvalStatus}</Text>
        <MiniRow title="Vehicle limit" value={String(item.vehicleAllowedLimit || 0)} />
        <View style={styles.row}>
          <Button label="Approve" small onPress={() => onAction('Partner', `/partners/${item._id}/approval`, { approvalStatus: 'approved', vehicleAllowedLimit: item.vehicleAllowedLimit || 1 })} />
          <Button label="Reject" small variant="secondary" onPress={() => onAction('Partner', `/partners/${item._id}/approval`, { approvalStatus: 'rejected' })} />
        </View>
      </View>
    );
  }
  if (section === 'businesses') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.businessName}</Text>
        <Text style={styles.caption}>{item.businessType} - {item.approvalStatus}</Text>
        <MiniRow title="Owner" value={user?.name || item.ownerName} />
        <MiniRow title="KYC" value={item.kycStatus || 'not_submitted'} />
        {item.kycConsent && (
          <>
            <MiniRow title="ID type" value={item.kycIdType} />
            <MiniRow title="ID no" value={item.kycIdNumber} />
            <Text style={styles.rowText}>Front: {item.kycFrontImage || '-'}</Text>
            <Text style={styles.rowText}>Back: {item.kycBackImage || '-'}</Text>
          </>
        )}
        <View style={styles.row}>
          <Button label="Approve" small onPress={() => onAction('Business', `/businesses/${item._id}/approval/approved`)} />
          <Button label="Reject" small variant="secondary" onPress={() => onAction('Business', `/businesses/${item._id}/approval/rejected`)} />
        </View>
        {item.kycStatus === 'pending' && (
          <View style={styles.row}>
            <Button label="Verify KYC" small onPress={() => onAction('Business KYC', `/businesses/${item._id}/kyc/verified`)} />
            <Button label="Reject KYC" small variant="secondary" onPress={() => onAction('Business KYC', `/businesses/${item._id}/kyc/rejected`)} />
          </View>
        )}
      </View>
    );
  }
  if (section === 'features') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.displayName}</Text>
        <Text style={styles.caption}>{item.name} - {item.featureType} - {item.unlockBy}</Text>
        <MiniRow title="Applies" value={(item.appliesTo || ['all']).join(', ')} />
        <MiniRow title="Cost" value={`Refs ${item.referralCost || 0}, Rs ${item.paymentAmount || 0}`} />
        <MiniRow title="Referral rule" value={`Verified ${item.verifiedReferralRequired || 0}, Unverified ${item.unverifiedReferralAllowed || 0}`} />
        <MiniRow title="Grants" value={`Vehicles ${item.vehicleLimitGranted || 0}, Bookings ${item.bookingLimitGranted || 0}, Leads ${item.leadCreditsGranted || 0}, Listings ${item.listingLimitGranted || 0}`} />
        <MiniRow title="Validity" value={item.validityDays ? `${item.validityDays} days` : 'lifetime'} />
        <Button label="Deactivate" small variant="secondary" onPress={() => onAction('Feature', `/features/${item._id}/deactivate`)} disabled={item.isActive === false} />
      </View>
    );
  }
  if (section === 'bookings') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.bookingId}</Text>
        <Text style={styles.caption}>{item.serviceType} - {item.status}</Text>
        <MiniRow title="Customer" value={item.customerId?.name || item.customerId} />
        <MiniRow title="Owner" value={item.ownerId?.name || item.ownerId} />
      </View>
    );
  }
  if (section === 'rules') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.ruleName}</Text>
        <Text style={styles.caption}>{item.targetType} - {item.serviceType} - {item.unlockBy}</Text>
        <MiniRow title="Referral / Payment" value={`${item.referralRequired || 0} referrals / Rs ${item.paymentAmount || 0}`} />
        <MiniRow title="Limits" value={`Vehicles ${item.vehicleLimit || 0}, Bookings ${item.bookingLimit || 0}, Leads ${item.leadCredits || 0}, Listings ${item.listingLimit || 0}`} />
        <MiniRow title="Review / Offers" value={`${item.reviewAccess ? 'reviews' : 'no reviews'} / ${item.competitorOfferAccess ? 'competitor offers' : 'no competitor offers'}`} />
        <Button label={item.isActive ? 'Deactivate Rule' : 'Already Inactive'} small variant="secondary" disabled={!item.isActive} onPress={() => onAction('Rule', `/rules/${item._id}/deactivate`, {})} />
      </View>
    );
  }
  if (section === 'transport-requests') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.pickupLocation} to {item.dropLocation}</Text>
        <Text style={styles.caption}>{item.requestId} - {item.serviceType} - {item.status}</Text>
        <MiniRow title="Customer" value={item.customerId?.name || item.customerId} />
        <MiniRow title="Offers" value={String((item.offers || []).length)} />
      </View>
    );
  }
  if (section === 'sale-listings') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.caption}>{item.brand} {item.model} - {item.status}</Text>
        <MiniRow title="Seller" value={item.sellerId?.name || item.sellerId} />
        <MiniRow title="Price" value={`Rs ${item.expectedPrice || 0}`} />
      </View>
    );
  }
  if (section === 'journeys') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.journeyId}</Text>
        <Text style={styles.caption}>{item.serviceType} - {item.status}</Text>
        <MiniRow title="Start confirmed" value={`${item.ownerStartConfirmed ? 'Owner' : '-'} / ${item.customerStartConfirmed ? 'Customer' : '-'}`} />
        <MiniRow title="End confirmed" value={`${item.ownerEndConfirmed ? 'Owner' : '-'} / ${item.customerEndConfirmed ? 'Customer' : '-'}`} />
        <MiniRow title="Inspection" value={item.inspectionStatus} />
      </View>
    );
  }
  if (section === 'disputes') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.ticketId || item.disputeId}</Text>
        <Text style={styles.caption}>{item.reason} - {item.status}</Text>
        <MiniRow title="Customer" value={item.customerId?.name || item.customerId} />
        <MiniRow title="Owner" value={item.ownerId?.name || item.ownerId} />
      </View>
    );
  }
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.brand} {item.model}</Text>
      <Text style={styles.caption}>{item.registrationNumber} - {item.adminApprovalStatus}</Text>
      <MiniRow title="Owner" value={user?.name || item.ownerId} />
      <View style={styles.row}>
        <Button label="Approve" small onPress={() => onAction('Vehicle', `/vehicles/${item._id}/approval/approved`)} />
        <Button label="Reject" small variant="secondary" onPress={() => onAction('Vehicle', `/vehicles/${item._id}/approval/rejected`)} />
      </View>
    </View>
  );
}

function AdminMoneyScreen() {
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [refundId, setRefundId] = useState('');
  const [disputeId, setDisputeId] = useState('');
  const [reason, setReason] = useState('Admin adjustment');
  const [adminAction, setAdminAction] = useState('approve_owner');

  async function call(label, path, body = {}, method = 'POST') {
    try {
      const res = await api(path, { method, body: JSON.stringify(body) });
      Alert.alert(label, res.message);
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <>
      <Panel title="Admin Wallet & Payment">
        <Field placeholder="User ID" value={userId} onChangeText={setUserId} />
        <Field placeholder="Amount" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        <Field placeholder="Reason" value={reason} onChangeText={setReason} />
        <View style={styles.row}>
          <Button label="Credit" small onPress={() => call('Wallet', `/wallets/${userId}/credit`, { amount: Number(amount || 0), reason })} disabled={!userId || !amount} />
          <Button label="Debit" small variant="secondary" onPress={() => call('Wallet', `/wallets/${userId}/debit`, { amount: Number(amount || 0), reason })} disabled={!userId || !amount} />
        </View>
        <View style={styles.row}>
          <Button label="Hold" small onPress={() => call('Wallet', `/wallets/${userId}/hold`, { amount: Number(amount || 0), reason })} disabled={!userId || !amount} />
          <Button label="Release" small variant="secondary" onPress={() => call('Wallet', `/wallets/${userId}/release`, { amount: Number(amount || 0), reason })} disabled={!userId || !amount} />
        </View>
        <Field placeholder="Booking ID optional" value={bookingId} onChangeText={setBookingId} />
        <Button label="Manual Admin Payment" onPress={() => call('Payment', '/payments/manual-admin', { userId, bookingId, amount: Number(amount || 0), paymentFor: 'manual_admin_payment', reason, creditWallet: true })} disabled={!userId || !amount} />
      </Panel>
      <Panel title="Admin Refunds">
        <Field placeholder="Refund ID" value={refundId} onChangeText={setRefundId} />
        <View style={styles.row}>
          <Button label="Approve" small onPress={() => call('Refund', `/refunds/${refundId}/approve`, {})} disabled={!refundId} />
          <Button label="Reject" small variant="secondary" onPress={() => call('Refund', `/refunds/${refundId}/reject`, {})} disabled={!refundId} />
        </View>
        <Button label="Process Refund" onPress={() => call('Refund', `/refunds/${refundId}/process`, {})} disabled={!refundId} />
      </Panel>
      <Panel title="Admin Disputes">
        <Field placeholder="Dispute ID" value={disputeId} onChangeText={setDisputeId} />
        <Field placeholder="Decision / notes" value={reason} onChangeText={setReason} />
        <Button label="Move Under Review" onPress={() => call('Dispute', `/disputes/${disputeId}/admin-review`, { adminDecision: reason })} disabled={!disputeId} />
        <Button label="Add Resolution" variant="secondary" onPress={() => call('Dispute', `/disputes/${disputeId}/admin/resolve`, { adminDecision: reason, resolutionNotes: reason, status: 'resolved', updateTrustScore: true }, 'PATCH')} disabled={!disputeId} />
        <Segment value={adminAction} onChange={setAdminAction} items={['approve_owner', 'approve_customer', 'close_ticket', 'refund', 'penalty', 'deduct_deposit', 'update_trust_score', 'ban_user']} />
        <Button label="Run Admin Action" onPress={() => call('Dispute', `/disputes/${disputeId}/admin-action`, { action: adminAction, amount: Number(amount || 0), reason, userId, refundMethod: 'wallet' })} disabled={!disputeId} />
      </Panel>
    </>
  );
}

function AdminTrustScreen() {
  const [entityType, setEntityType] = useState('customer');
  const [entityId, setEntityId] = useState('');
  const [score, setScore] = useState('');
  const [reason, setReason] = useState('Admin override');

  async function overrideScore() {
    try {
      const res = await api(`/trust-scores/${entityType}/${entityId}/override`, {
        method: 'POST',
        body: JSON.stringify({ score: Number(score || 0), reason })
      });
      Alert.alert('Trust Score', res.message);
    } catch (error) {
      Alert.alert('Trust Score', error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <Panel title="Admin Trust Score">
      <Segment value={entityType} onChange={setEntityType} items={['customer', 'owner', 'driver', 'vehicle']} />
      <Field placeholder="Entity ID" value={entityId} onChangeText={setEntityId} />
      <Field placeholder="Score 0-100" keyboardType="numeric" value={score} onChangeText={setScore} />
      <Field placeholder="Reason" value={reason} onChangeText={setReason} />
      <Button label="Override Score" onPress={overrideScore} disabled={!entityId || !score} />
    </Panel>
  );
}

function MoneyScreen({ user, selectedBooking }) {
  const [wallet, setWallet] = useState(null);
  const [history, setHistory] = useState([]);
  const [amount, setAmount] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [journeyId, setJourneyId] = useState('');
  const [settlementId, setSettlementId] = useState('');
  const [refundId, setRefundId] = useState('');

  async function call(label, path, body, method = 'POST') {
    try {
      const res = await api(path, { method, body: JSON.stringify(body) });
      Alert.alert(label, res.message);
      return res.data;
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Request failed');
      return null;
    }
  }

  async function loadWallet() {
    try {
      const [walletRes, historyRes] = await Promise.all([api('/wallets/mine'), api('/wallets/mine/history')]);
      setWallet(walletRes.data);
      setHistory(historyRes.data);
    } catch (error) {
      Alert.alert('Wallet', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function createPayment() {
    const data = await call('Payment', '/payments/orders', {
      bookingId: selectedBooking?._id,
      amount: Number(amount || 0),
      paymentFor: 'booking',
      paymentMethod: 'razorpay'
    });
    if (data?.payment?._id) setPaymentId(data.payment._id);
  }

  async function calculateSettlement() {
    const data = await call('Settlement', '/settlements/calculate', { journeyId });
    if (data?._id) setSettlementId(data._id);
  }

  async function createRefund() {
    const data = await call('Refund', '/refunds', {
      paymentId,
      bookingId: selectedBooking?._id,
      amount: Number(amount || 0),
      reason: 'Customer refund',
      refundMethod: 'wallet',
      userId: user._id
    });
    if (data?._id) setRefundId(data._id);
  }

  return (
    <>
      <SelectedBooking booking={selectedBooking} />
      <Panel title="Wallet">
        <Button label="Load Wallet" onPress={loadWallet} />
        {wallet && (
          <View style={styles.metrics}>
            <Metric label="Balance" value={`Rs ${wallet.balance}`} />
            <Metric label="Locked" value={`Rs ${wallet.lockedBalance}`} />
            <Metric label="Credit" value={`Rs ${wallet.totalCredit}`} />
          </View>
        )}
        <Field placeholder="Amount" keyboardType="numeric" value={amount} onChangeText={setAmount} />
        <View style={styles.row}>
          <Button label="Hold" small onPress={() => call('Wallet', '/wallets/mine/hold', { amount: Number(amount || 0), referenceType: 'booking', referenceId: selectedBooking?._id })} />
          <Button label="Release" small variant="secondary" onPress={() => call('Wallet', '/wallets/mine/release', { amount: Number(amount || 0), referenceType: 'booking', referenceId: selectedBooking?._id })} />
        </View>
        {history.slice(0, 4).map((item) => <MiniRow key={item._id} title={`${item.type} Rs ${item.amount}`} value={item.status} />)}
      </Panel>
      <Panel title="Payments">
        <Field placeholder="Payment ID" value={paymentId} onChangeText={setPaymentId} />
        <Button label="Create Razorpay Order" onPress={createPayment} disabled={!selectedBooking?._id || !amount} />
        <Button label="Mark Cash Payment" variant="secondary" onPress={() => call('Payment', '/payments/cash', { bookingId: selectedBooking?._id, amount: Number(amount || 0), paymentFor: 'booking' })} disabled={!selectedBooking?._id || !amount} />
        <Button label="Verify Payment" onPress={() => call('Payment', `/payments/${paymentId}/verify`, { gatewayPaymentId: 'manual-test-payment' })} disabled={!paymentId} />
      </Panel>
      <Panel title="Settlement & Refund">
        <Field placeholder="Journey ID" value={journeyId} onChangeText={setJourneyId} />
        <Button label="Calculate Settlement" onPress={calculateSettlement} disabled={!journeyId} />
        <Field placeholder="Settlement ID" value={settlementId} onChangeText={setSettlementId} />
        <View style={styles.row}>
          <Button label="Approve" small onPress={() => call('Settlement', `/settlements/${settlementId}/approve`, {})} disabled={!settlementId} />
          <Button label="Complete" small variant="secondary" onPress={() => call('Settlement', `/settlements/${settlementId}/complete`, {})} disabled={!settlementId} />
        </View>
        <Field placeholder="Refund ID" value={refundId} onChangeText={setRefundId} />
        <Button label="Create Refund" onPress={createRefund} disabled={!amount} />
        <Button label="Process Refund" variant="secondary" onPress={() => call('Refund', `/refunds/${refundId}/process`, {})} disabled={!refundId} />
      </Panel>
    </>
  );
}

function TrustScreen({ user, selectedBooking }) {
  const [entityType, setEntityType] = useState('customer');
  const [entityId, setEntityId] = useState(user._id);
  const [score, setScore] = useState(null);

  async function fetchScore(path, method = 'GET') {
    try {
      const res = await api(path, { method, ...(method === 'POST' ? { body: JSON.stringify({ entityType, entityId }) } : {}) });
      setScore(res.data);
      Alert.alert('Trust Score', res.message);
    } catch (error) {
      Alert.alert('Trust Score', error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <>
      <SelectedBooking booking={selectedBooking} />
      <Panel title="Trust Score">
        <Segment value={entityType} onChange={(value) => {
          setEntityType(value);
          if (value === 'vehicle' && selectedBooking?.vehicleId?._id) setEntityId(selectedBooking.vehicleId._id);
          if (value !== 'vehicle') setEntityId(user._id);
        }} items={['customer', 'owner', 'driver', 'vehicle']} />
        <Field placeholder="Entity ID" value={entityId} onChangeText={setEntityId} />
        <View style={styles.row}>
          <Button label="Calculate" small onPress={() => fetchScore('/trust-scores/calculate', 'POST')} />
          <Button label="Get" small variant="secondary" onPress={() => fetchScore(`/trust-scores/${entityType}/${entityId}`)} />
        </View>
        {score && (
          <View style={styles.scoreBox}>
            <Text style={styles.score}>{score.score}</Text>
            <Text style={styles.cardTitle}>{score.grade}</Text>
            {score.disputePending && <Text style={styles.warningText}>Dispute Pending</Text>}
          </View>
        )}
      </Panel>
    </>
  );
}

function ReviewScreen({ user }) {
  const [targetUserId, setTargetUserId] = useState(user._id);
  const [reviews, setReviews] = useState([]);
  const [reviewsLocked, setReviewsLocked] = useState(false);
  const [disputeUnderReview, setDisputeUnderReview] = useState(false);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [replyText, setReplyText] = useState({});

  // Additional checklist inputs for review creation
  const [exactCarDelivered, setExactCarDelivered] = useState(true);
  const [driverMatchesBookingId, setDriverMatchesBookingId] = useState(true);
  const [fuelStatusOk, setFuelStatusOk] = useState(true);
  const [carConditionOk, setCarConditionOk] = useState(true);
  const [reviewImage, setReviewImage] = useState('');

  async function loadReviews() {
    try {
      const res = await api(`/reviews/user/${targetUserId}`);
      setReviews(res.data.reviews || []);
      setReviewsLocked(Boolean(res.data.reviewsLocked));
      setDisputeUnderReview(Boolean(res.data.disputeUnderReview));
    } catch (error) {
      Alert.alert('Reviews', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function submitReview() {
    try {
      const res = await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          reviewTo: targetUserId,
          bookingId,
          rating: Number(rating || 5),
          comment,
          exactCarDelivered,
          driverMatchesBookingId,
          fuelStatusOk,
          carConditionOk,
          images: reviewImage ? [reviewImage] : []
        })
      });
      Alert.alert('Reviews', res.message);
      loadReviews();
    } catch (error) {
      Alert.alert('Reviews', error instanceof Error ? error.message : 'Request failed');
    }
  }

  async function submitReply(reviewId) {
    try {
      const text = replyText[reviewId];
      if (!text) return Alert.alert('Reply', 'Enter reply text first');
      const res = await api(`/reviews/${reviewId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      Alert.alert('Reply', res.message);
      setReplyText({ ...replyText, [reviewId]: '' });
      loadReviews();
    } catch (error) {
      Alert.alert('Reply', error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <Panel title="Reviews & Feedbacks">
      <Field placeholder="User ID" value={targetUserId} onChangeText={setTargetUserId} />
      <Button label="Load Reviews" onPress={loadReviews} disabled={!targetUserId} />
      {disputeUnderReview && <Text style={styles.warningText}>Dispute Under Review</Text>}
      
      <Panel title="Write a Review">
        <Field placeholder="Booking ID for new review" value={bookingId} onChangeText={setBookingId} />
        <Field placeholder="Rating 1-5" keyboardType="numeric" value={rating} onChangeText={setRating} />
        <Field placeholder="Comment" value={comment} onChangeText={setComment} />
        <Field placeholder="Image URL (optional)" value={reviewImage} onChangeText={setReviewImage} />
        
        <Text style={{ fontWeight: 'bold', marginVertical: 6 }}>Rider checks:</Text>
        <Segment value={exactCarDelivered ? 'exact_car' : 'different_car'} onChange={(val) => setExactCarDelivered(val === 'exact_car')} items={['exact_car', 'different_car']} />
        
        <Text style={{ fontWeight: 'bold', marginVertical: 6 }}>Owner checks:</Text>
        <Segment value={driverMatchesBookingId ? 'driver_matched' : 'driver_mismatch'} onChange={(val) => setDriverMatchesBookingId(val === 'driver_matched')} items={['driver_matched', 'driver_mismatch']} />
        <View style={styles.row}>
          <Button label={fuelStatusOk ? "Fuel Correct" : "Fuel Mismatch"} small variant={fuelStatusOk ? "primary" : "secondary"} onPress={() => setFuelStatusOk(!fuelStatusOk)} />
          <Button label={carConditionOk ? "Condition Ok" : "Damage Found"} small variant={carConditionOk ? "primary" : "secondary"} onPress={() => setCarConditionOk(!carConditionOk)} />
        </View>

        <Button label="Submit Review" onPress={submitReview} disabled={!bookingId || !targetUserId} />
      </Panel>

      {reviewsLocked ? (
        <Text style={styles.warningText}>Reviews history is locked. Please purchase/unlock View Customer Reviews in Features store tab.</Text>
      ) : (
        reviews.map((item) => (
          <View key={item._id} style={styles.card}>
            <Text style={styles.cardTitle}>{item.rating}/5 by {item.reviewBy?.name || 'User'}</Text>
            <Text style={styles.rowText}>{item.comment}</Text>
            
            {item.exactCarDelivered !== undefined && (
              <Text style={styles.caption}>Exact car delivered: {item.exactCarDelivered ? 'Yes' : 'No'}</Text>
            )}
            {item.driverMatchesBookingId !== undefined && (
              <Text style={styles.caption}>Driver matches booking: {item.driverMatchesBookingId ? 'Yes' : 'No'}</Text>
            )}

            <View style={{ borderLeftWidth: 2, borderLeftColor: colors.gold, paddingLeft: 10, marginVertical: 8 }}>
              <Text style={{ fontWeight: 'bold', fontSize: 11, color: colors.muted }}>Replies:</Text>
              {(item.replies || []).map((r, i) => (
                <Text key={i} style={styles.caption}>
                  {r.replyBy?.name || 'User'}: {r.text}
                </Text>
              ))}
            </View>

            <View style={styles.row}>
              <Field
                placeholder="Write a reply..."
                style={{ flex: 1, marginBottom: 0, minHeight: 40 }}
                value={replyText[item._id] || ''}
                onChangeText={(txt) => setReplyText({ ...replyText, [item._id]: txt })}
              />
              <Button label="Reply" small onPress={() => submitReply(item._id)} />
            </View>
          </View>
        ))
      )}
    </Panel>
  );
}

function CrmScreen() {
  const [customerId, setCustomerId] = useState('');
  const [note, setNote] = useState('');
  const [tag, setTag] = useState('');
  const [items, setItems] = useState([]);

  async function call(label, path, body, method = 'POST') {
    try {
      const res = await api(path, { method, body: JSON.stringify(body) });
      Alert.alert(label, res.message);
      return res.data;
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Request failed');
      return null;
    }
  }

  async function loadCrm() {
    try {
      const res = await api('/crm/customers');
      setItems(res.data);
    } catch (error) {
      Alert.alert('CRM', error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <Panel title="Owner CRM">
      <Field placeholder="Customer ID" value={customerId} onChangeText={setCustomerId} />
      <Field placeholder="Customer note" value={note} onChangeText={setNote} />
      <Button label="Save Note" onPress={() => call('CRM', `/crm/customers/${customerId}/notes`, { notes: note })} disabled={!customerId} />
      <Field placeholder="Tag" value={tag} onChangeText={setTag} />
      <View style={styles.row}>
        <Button label="Add Tag" small onPress={() => call('CRM', `/crm/customers/${customerId}/tags`, { tag })} disabled={!customerId || !tag} />
        <Button label="Favourite" small variant="secondary" onPress={() => call('CRM', `/crm/customers/${customerId}/favourite/mark`, {})} disabled={!customerId} />
      </View>
      <View style={styles.row}>
        <Button label="Blacklist" small onPress={() => call('CRM', `/crm/customers/${customerId}/blacklist/add`, {})} disabled={!customerId} />
        <Button label="Follow up" small variant="secondary" onPress={() => call('CRM', `/crm/customers/${customerId}/follow-up`, { nextFollowUpDate: new Date().toISOString(), reminderNotes: note })} disabled={!customerId} />
      </View>
      <Button label="Get CRM Customer List" onPress={loadCrm} />
      {items.map((item) => <MiniRow key={item._id} title={item.customerId?.name || item.customerId?._id || item.customerId} value={item.isBlacklisted ? 'blacklisted' : item.isFavourite ? 'favourite' : item.tags.join(', ')} />)}
    </Panel>
  );
}

function DisputeScreen({ selectedBooking }) {
  const [journeyId, setJourneyId] = useState('');
  const [againstUser, setAgainstUser] = useState('');
  const [disputeId, setDisputeId] = useState('');
  const [reason, setReason] = useState('damage');
  const [description, setDescription] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [statement, setStatement] = useState('');
  const [ticket, setTicket] = useState(null);

  async function call(label, path, body, method = 'POST') {
    try {
      const res = await api(path, { method, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) });
      Alert.alert(label, res.message);
      return res.data;
    } catch (error) {
      Alert.alert(label, error instanceof Error ? error.message : 'Request failed');
      return null;
    }
  }

  async function raiseDispute() {
    const data = await call('Dispute', '/disputes/create', {
      bookingId: selectedBooking?._id,
      journeyId,
      raisedAgainst: againstUser,
      reason,
      description,
      proofImages: proofUrl ? [proofUrl] : []
    });
    if (data?._id) setDisputeId(data._id);
    if (data) setTicket(data);
  }

  return (
    <>
      <SelectedBooking booking={selectedBooking} />
      <Panel title="Disputes">
        <Field placeholder="Journey ID optional" value={journeyId} onChangeText={setJourneyId} />
        <Field placeholder="Against user ID" value={againstUser} onChangeText={setAgainstUser} />
        <Segment value={reason} onChange={setReason} items={['damage', 'inspection_rejected', 'false_damage', 'fuel_mismatch', 'km_mismatch', 'condition_mismatch', 'refund', 'payment', 'late_return', 'vehicle_condition']} />
        <Field placeholder="Description" value={description} onChangeText={setDescription} />
        <Button label="Raise Dispute" onPress={raiseDispute} disabled={!againstUser || !selectedBooking?._id} />
        <Field placeholder="Dispute/Ticket ID" value={disputeId} onChangeText={setDisputeId} />
        <Field placeholder="Proof URL" value={proofUrl} onChangeText={setProofUrl} />
        <Button label="Upload Proof" onPress={() => call('Dispute', `/disputes/${disputeId}/proof`, { images: [proofUrl] }, 'PATCH')} disabled={!disputeId || !proofUrl} />
        <Field placeholder="Owner/customer statement" value={statement} onChangeText={setStatement} />
        <View style={styles.row}>
          <Button label="Reply" small onPress={() => call('Dispute', '/disputes/reply', { disputeId, statement, images: proofUrl ? [proofUrl] : [] })} disabled={!disputeId || !statement} />
          <Button label="Get Ticket" small variant="secondary" onPress={async () => { const data = await call('Dispute', `/disputes/${disputeId}`, {}, 'GET'); if (data) setTicket(data); }} disabled={!disputeId} />
        </View>
        <Button label="Close Dispute" variant="secondary" onPress={() => call('Dispute', `/disputes/${disputeId}/close`, {})} disabled={!disputeId} />
        {ticket && <MiniRow title={ticket.ticketId || ticket.disputeId || ticket._id} value={ticket.status} />}
      </Panel>
    </>
  );
}

function BookingList({ items, reload, onSelect, selectedBooking }) {
  useEffect(() => { reload(); }, []);
  return (
    <>
      <Button label="Refresh Bookings" onPress={reload} />
      {items.map((item) => (
        <View key={item._id} style={[styles.card, selectedBooking?._id === item._id && styles.cardActive]}>
          <Text style={styles.cardTitle}>{item.bookingId}</Text>
          <Text style={styles.caption}>{item.serviceType} - {item.status}</Text>
          <Text style={styles.rowText}>ID: {item._id}</Text>
          <Button label="Use this booking" small onPress={() => onSelect(item)} />
        </View>
      ))}
      {!items.length && <Text style={styles.empty}>Bookings yahan aayengi.</Text>}
    </>
  );
}

function Profile({
  user,
  onLogout,
  profileEdit,
  setProfileEdit,
  submitProfileUpdate,
  savedAddresses,
  newAddress,
  setNewAddress,
  addAddress,
  removeAddress,
  emergencyContacts,
  newContact,
  setNewContact,
  addContact,
  removeContact,
  preferences,
  setPreferences,
  savePreferences,
  blockedOwners,
  toggleBlockOwner,
  availablePlans,
  activePlans,
  purchasePlan,
  documentRequest,
  setDocumentRequest,
  submitDocumentUpdateRequest
}) {
  const [profileView, setProfileView] = useState('basic'); // basic, edit, addresses, contacts, preferences, documents, plans, blocks

  const referralLevelColor = {
    Bronze: '#CD7F32',
    Silver: '#C0C0C0',
    Gold: '#FFD700',
    Platinum: '#E5E4E2'
  }[user.referralLevel || 'Bronze'];

  return (
    <Panel title="Profile Console">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
        <Button label="Basic Info" small onPress={() => setProfileView('basic')} variant={profileView === 'basic' ? 'primary' : 'secondary'} />
        <Button label="Edit Info" small onPress={() => setProfileView('edit')} variant={profileView === 'edit' ? 'primary' : 'secondary'} />
        <Button label="Addresses" small onPress={() => setProfileView('addresses')} variant={profileView === 'addresses' ? 'primary' : 'secondary'} />
        <Button label="Emergency" small onPress={() => setProfileView('contacts')} variant={profileView === 'contacts' ? 'primary' : 'secondary'} />
        <Button label="Preferences" small onPress={() => setProfileView('preferences')} variant={profileView === 'preferences' ? 'primary' : 'secondary'} />
        <Button label="DL & KYC" small onPress={() => setProfileView('documents')} variant={profileView === 'documents' ? 'primary' : 'secondary'} />
        <Button label="Plans & Referral" small onPress={() => setProfileView('plans')} variant={profileView === 'plans' ? 'primary' : 'secondary'} />
        <Button label="Blocks" small onPress={() => setProfileView('blocks')} variant={profileView === 'blocks' ? 'primary' : 'secondary'} />
      </View>

      {profileView === 'basic' && (
        <>
          <View style={{ marginVertical: 12, alignItems: 'center', padding: 12, backgroundColor: colors.bg, borderRadius: 8 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: referralLevelColor }}>
              ✦ {user.referralLevel || 'Bronze'} Level Member ✦
            </Text>
            <Text style={styles.caption}>Lifetime Earned: {user.referralPointsWallet?.lifetimePoints || 0} Points</Text>
          </View>

          <MiniRow title="Name" value={user.name} />
          <MiniRow title="Email" value={user.email || '-'} />
          <MiniRow title="Mobile" value={user.mobile} />
          <MiniRow title="Date of Birth" value={user.dob ? new Date(user.dob).toLocaleDateString() : 'Not Set'} />
          <MiniRow title="Gender" value={user.gender || 'Not Set'} />
          <MiniRow title="Reputation Trust Score" value={`${user.reputation?.trustScore || 100}/100`} />
          <MiniRow title="Completed Bookings" value={String(user.reputation?.completedBookingsCount || 0)} />
          <MiniRow title="Wallet Balance" value={`${user.referralPointsWallet?.availablePoints || 0} pts`} />
          <Button label="Logout Account" variant="secondary" onPress={onLogout} />
        </>
      )}

      {profileView === 'edit' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Personal Info</Text>
          <Field placeholder="YYYY-MM-DD" label="DOB" value={profileEdit.dob} onChangeText={dob => setProfileEdit({ ...profileEdit, dob })} />
          <Text style={styles.caption}>Gender</Text>
          <Segment value={profileEdit.gender} onChange={gender => setProfileEdit({ ...profileEdit, gender })} items={['male', 'female', 'other', 'unspecified']} />
          <Text style={styles.sectionLabel}>Address Details</Text>
          <Field placeholder="State" value={profileEdit.state} onChangeText={state => setProfileEdit({ ...profileEdit, state })} />
          <Field placeholder="District" value={profileEdit.district} onChangeText={district => setProfileEdit({ ...profileEdit, district })} />
          <Field placeholder="City" value={profileEdit.city} onChangeText={city => setProfileEdit({ ...profileEdit, city })} />
          <Field placeholder="Pincode" value={profileEdit.pincode} onChangeText={pincode => setProfileEdit({ ...profileEdit, pincode })} />
          <Button label="Save Changes" onPress={submitProfileUpdate} />
        </View>
      )}

      {profileView === 'addresses' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Saved Addresses</Text>
          {savedAddresses.map((addr, idx) => (
            <View key={idx} style={{ padding: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 6, marginVertical: 4 }}>
              <Text style={styles.miniTitle}>{addr.label}</Text>
              <Text style={styles.caption}>{addr.address}</Text>
              <Button label="Delete" small variant="secondary" onPress={() => removeAddress(idx)} />
            </View>
          ))}
          {!savedAddresses.length && <Text style={styles.empty}>No saved addresses.</Text>}

          <Text style={styles.sectionLabel}>Add New Address</Text>
          <Segment value={newAddress.label} onChange={label => setNewAddress({ ...newAddress, label })} items={['Home', 'Office', 'Hotel', 'Friend', 'Other']} />
          <Field placeholder="Full Address Details" value={newAddress.address} onChangeText={address => setNewAddress({ ...newAddress, address })} />
          <Button label="Save Address" onPress={addAddress} disabled={!newAddress.address} />
        </View>
      )}

      {profileView === 'contacts' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Emergency Contacts (Private)</Text>
          {emergencyContacts.map((cnt, idx) => (
            <View key={idx} style={{ padding: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 6, marginVertical: 4 }}>
              <Text style={styles.miniTitle}>{cnt.name} ({cnt.relation})</Text>
              <Text style={styles.caption}>Mobile: {cnt.mobile} {cnt.email ? `| Email: ${cnt.email}` : ''}</Text>
              <Button label="Delete" small variant="secondary" onPress={() => removeContact(idx)} />
            </View>
          ))}
          {!emergencyContacts.length && <Text style={styles.empty}>No emergency contacts added yet.</Text>}

          <Text style={styles.sectionLabel}>Add Emergency Contact</Text>
          <Field placeholder="Name" value={newContact.name} onChangeText={name => setNewContact({ ...newContact, name })} />
          <Field placeholder="Relation" value={newContact.relation} onChangeText={relation => setNewContact({ ...newContact, relation })} />
          <Field placeholder="Mobile" value={newContact.mobile} onChangeText={mobile => setNewContact({ ...newContact, mobile })} />
          <Field placeholder="Email (Optional)" value={newContact.email} onChangeText={email => setNewContact({ ...newContact, email })} />
          <Button label="Save Contact" onPress={addContact} disabled={!newContact.name || !newContact.mobile} />
        </View>
      )}

      {profileView === 'preferences' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Self Drive Search Preferences</Text>
          <Text style={styles.caption}>Transmission</Text>
          <Segment value={preferences.selfDrive.transmission} onChange={val => setPreferences({ ...preferences, selfDrive: { ...preferences.selfDrive, transmission: val } })} items={['manual', 'automatic', 'both', '']} />
          <Text style={styles.caption}>Fuel Type</Text>
          <Segment value={preferences.selfDrive.fuelType} onChange={val => setPreferences({ ...preferences, selfDrive: { ...preferences.selfDrive, fuelType: val } })} items={['petrol', 'diesel', 'cng', 'electric', 'hybrid', 'any', '']} />
          <Button label="Save Preferences" onPress={savePreferences} />
        </View>
      )}

      {profileView === 'documents' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Driving License Status</Text>
          <View style={{ padding: 12, backgroundColor: colors.bg, borderRadius: 6 }}>
            <Text style={styles.miniTitle}>Status: {user.documents?.drivingLicense?.status?.toUpperCase() || 'UNVERIFIED'}</Text>
            {user.documents?.drivingLicense?.rejectReason && (
              <Text style={styles.warningText}>Rejection Reason: {user.documents.drivingLicense.rejectReason}</Text>
            )}
          </View>

          <Text style={styles.sectionLabel}>Submit / Update Document Request</Text>
          <Segment value={documentRequest.documentType} onChange={val => setDocumentRequest({ ...documentRequest, documentType: val })} items={['drivingLicense', 'identityProof']} />
          <Field placeholder="Document Number" value={documentRequest.dlNumber} onChangeText={val => setDocumentRequest({ ...documentRequest, dlNumber: val })} />
          <Field placeholder="Front Image URL" value={documentRequest.frontImage} onChangeText={val => setDocumentRequest({ ...documentRequest, frontImage: val })} />
          <Field placeholder="Back Image URL" value={documentRequest.backImage} onChangeText={val => setDocumentRequest({ ...documentRequest, backImage: val })} />
          <Field placeholder="Expiry Date YYYY-MM-DD" value={documentRequest.expiryDate} onChangeText={val => setDocumentRequest({ ...documentRequest, expiryDate: val })} />
          <Field placeholder="Reason for update" value={documentRequest.reason} onChangeText={val => setDocumentRequest({ ...documentRequest, reason: val })} />
          <Button label="Submit Verification Request" onPress={submitDocumentUpdateRequest} />
        </View>
      )}

      {profileView === 'plans' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Active Subscription Slots</Text>
          {activePlans.map((pl, idx) => (
            <View key={idx} style={{ padding: 12, backgroundColor: colors.bg, borderRadius: 6, marginBottom: 8 }}>
              <Text style={styles.miniTitle}>{pl.planId?.planName}</Text>
              <Text style={styles.caption}>Slots: {pl.currentUsage} / {pl.vehicleLimit} used</Text>
              <Text style={styles.caption}>Status: {pl.status.toUpperCase()}</Text>
            </View>
          ))}
          {!activePlans.length && <Text style={styles.empty}>No active plans. 1 personal vehicle allowed free.</Text>}

          <Text style={styles.sectionLabel}>Available Subscription Plans</Text>
          {availablePlans.map((pl, idx) => (
            <View key={idx} style={{ padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 6, marginVertical: 6 }}>
              <Text style={styles.miniTitle}>{pl.planName} ({pl.module.toUpperCase()})</Text>
              <Text style={styles.caption}>Vehicle Limit: {pl.vehicleLimit} | Duration: {pl.durationDays} Days</Text>
              <Text style={styles.caption}>Price: Rs {pl.price} or {pl.referralRequired} referral points</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Button label="Buy with referral" small onPress={() => purchasePlan(pl._id, 'referral')} />
                <Button label="Buy with payment" small variant="secondary" onPress={() => purchasePlan(pl._id, 'payment')} />
              </View>
            </View>
          ))}
        </View>
      )}

      {profileView === 'blocks' && (
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionLabel}>Blocked Owners List</Text>
          {blockedOwners.map((ownerId, idx) => (
            <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 6 }}>
              <Text style={styles.rowText}>Owner ID: {ownerId}</Text>
              <Button label="Unblock" small onPress={() => toggleBlockOwner(ownerId, true)} />
            </View>
          ))}
          {!blockedOwners.length && <Text style={styles.empty}>No blocked owners.</Text>}
        </View>
      )}
    </Panel>
  );
}

function VehicleCard({ vehicle, onBook }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{vehicle.brand} {vehicle.model}</Text>
      <Text style={styles.caption}>{vehicle.vehicleType} - {vehicle.serviceTypes.join(', ')}</Text>
      <Text style={styles.rowText}>{vehicle.fuelType || '-'} | {vehicle.transmission || '-'} | {vehicle.registrationNumber || '-'}</Text>
      <Text style={styles.rowText}>{vehicle.city || '-'}, {vehicle.district || '-'}</Text>
      {vehicle.features && <Text style={styles.caption}>{Object.entries(vehicle.features).filter(([, enabled]) => enabled).map(([key]) => key.replace(/([A-Z])/g, ' $1')).join(', ') || 'No features listed'}</Text>}
      <Text style={styles.price}>Rs {vehicle.pricePerDay || vehicle.pricePerKm || 0}</Text>
      <Button label="Request booking" small onPress={onBook} />
    </View>
  );
}

function SelectedBooking({ booking }) {
  if (!booking) return <Text style={styles.empty}>Booking tab se booking select karein.</Text>;
  return (
    <View style={styles.selected}>
      <Text style={styles.selectedTitle}>{booking.bookingId}</Text>
      <Text style={styles.caption}>{booking._id}</Text>
    </View>
  );
}

function Metric({ label, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function MiniRow({ title, value }) {
  return (
    <View style={styles.miniRow}>
      <Text style={styles.miniTitle}>{title}</Text>
      <Text style={styles.miniValue} selectable>{value || '-'}</Text>
    </View>
  );
}

function Button({ label, onPress, variant = 'primary', small = false, disabled = false }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.button, small && styles.buttonSmall, variant === 'secondary' && styles.buttonSecondary, disabled && styles.buttonDisabled]}>
      <Text style={[styles.buttonText, variant === 'secondary' && styles.buttonTextSecondary, disabled && styles.buttonTextDisabled]}>{label}</Text>
    </Pressable>
  );
}

function Field(props) {
  return <TextInput autoCapitalize="none" autoCorrect={false} {...props} placeholderTextColor={colors.muted} style={[styles.input, props.style]} />;
}

function Segment({ value, onChange, items }) {
  return (
    <View style={styles.segment}>
      {items.map((item) => (
        <Pressable key={item} onPress={() => onChange(item)} style={[styles.segmentBtn, value === item && styles.segmentActive]}>
          <Text style={[styles.segmentText, value === item && styles.segmentTextActive]}>{item.replaceAll('_', ' ')}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function FeatureStoreScreen({ user, reloadUser }) {
  const [features, setFeatures] = useState([]);
  const [activeUnlocks, setActiveUnlocks] = useState([]);
  const [aadhaarNumber, setAadhaarNumber] = useState(user.aadhaarDetails?.aadhaarNumber || '');
  const [nameOnAadhaar, setNameOnAadhaar] = useState(user.aadhaarDetails?.nameOnAadhaar || '');

  async function loadFeatures() {
    try {
      const res = await api('/features');
      setFeatures(res.data.features || []);
      setActiveUnlocks(res.data.activeUnlocks || []);
    } catch (err) {
      Alert.alert('Features', err.message);
    }
  }

  async function unlockFeature(featureId, method) {
    try {
      const res = await api('/features/unlock', {
        method: 'POST',
        body: JSON.stringify({ featureId, method })
      });
      Alert.alert('Features', res.message);
      loadFeatures();
      reloadUser();
    } catch (err) {
      Alert.alert('Features', err.message);
    }
  }

  async function verifyAadhaar() {
    try {
      const res = await api('/features/verify-aadhaar', {
        method: 'POST',
        body: JSON.stringify({ aadhaarNumber, nameOnAadhaar })
      });
      Alert.alert('Aadhaar', res.message);
      reloadUser();
    } catch (err) {
      Alert.alert('Aadhaar', err.message);
    }
  }

  useEffect(() => {
    loadFeatures();
  }, []);

  return (
    <View style={{ gap: 12 }}>
      <Panel title="Referral & Wallet Points">
        <View style={styles.metrics}>
          <Metric label="Referral Points" value={String(user.points || 0)} />
          <Metric label="Aadhaar Status" value={user.isAadhaarVerified ? 'VERIFIED' : 'NOT VERIFIED'} />
        </View>
      </Panel>

      <Panel title="Aadhaar KYC Verification">
        <Field placeholder="Aadhaar Card Number" value={aadhaarNumber} onChangeText={setAadhaarNumber} />
        <Field placeholder="Name on Aadhaar Card" value={nameOnAadhaar} onChangeText={setNameOnAadhaar} />
        <Button label="Submit Aadhaar Verification" onPress={verifyAadhaar} />
      </Panel>

      <Panel title="Unlock Premium Features">
        {features.map((feature) => {
          const active = activeUnlocks.filter(f => f.featureType === feature.name);
          return (
            <View key={feature._id} style={[styles.card, active.length > 0 && { borderColor: colors.green, borderWidth: 1 }]}>
              <Text style={styles.cardTitle}>{feature.displayName}</Text>
              <Text style={styles.caption}>Type: {feature.name}</Text>
              <Text style={styles.rowText}>
                Cost: {feature.referralCost} points OR Rs {feature.paymentAmount}
              </Text>
              <Text style={styles.rowText}>
                Validity: {feature.validityDays > 0 ? `${feature.validityDays} Days` : 'Lifetime'}
              </Text>
              {feature.vehicleLimitGranted > 0 && (
                <Text style={styles.rowText}>Grants: +{feature.vehicleLimitGranted} Car Limit</Text>
              )}
              {feature.leadCreditsGranted > 0 && (
                <Text style={styles.rowText}>Grants: +{feature.leadCreditsGranted} Lead Credits</Text>
              )}
              {feature.listingLimitGranted > 0 && (
                <Text style={styles.rowText}>Grants: +{feature.listingLimitGranted} Sale Listing Slot</Text>
              )}
              {active.map((u, i) => (
                <Text key={i} style={{ color: colors.green, fontWeight: '700', marginTop: 4 }}>
                  Unlocked! (Expires: {u.expiresAt ? new Date(u.expiresAt).toLocaleDateString() : 'Never'})
                </Text>
              ))}
              <View style={[styles.row, { marginTop: 10 }]}>
                <Button label="Buy with Points" small onPress={() => unlockFeature(feature._id, 'referral')} />
                <Button label="Buy with cash" small variant="secondary" onPress={() => unlockFeature(feature._id, 'payment')} />
              </View>
            </View>
          );
        })}
      </Panel>
    </View>
  );
}

function RideShareScreen({ user }) {
  const [subTab, setSubTab] = useState('search'); // search, my_postings, my_bookings
  const [pickupStop, setPickupStop] = useState('');
  const [dropStop, setDropStop] = useState('');
  const [rides, setRides] = useState([]);
  
  // Create Posting Form
  const [vehicleId, setVehicleId] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('4');
  const [bookingMode, setBookingMode] = useState('auto_confirm');
  const [startTime, setStartTime] = useState(new Date(Date.now() + 2 * 3600 * 1000).toISOString());
  const [amenitiesText, setAmenitiesText] = useState('AC, Music');
  const [minVerifiedUsers, setMinVerifiedUsers] = useState('0');
  const [driverName, setDriverName] = useState('');
  const [driverMobile, setDriverMobile] = useState('');
  const [isDriverSelf, setIsDriverSelf] = useState(true);
  const [stopsList, setStopsList] = useState([{ name: '', fareFromPrevious: 0 }]);

  // Booking Form Modal/Fields
  const [selectedRide, setSelectedRide] = useState(null);
  const [seatsBooked, setSeatsBooked] = useState('1');
  const [bookingPassName, setBookingPassName] = useState('');
  const [bookingPassMobile, setBookingPassMobile] = useState('');
  const [isPassSelf, setIsPassSelf] = useState(true);

  // My Data
  const [myBookings, setMyBookings] = useState([]);
  const [myPostings, setMyPostings] = useState([]);

  async function loadMyRideShareData() {
    try {
      const res = await api('/ride-shares/mine');
      setMyBookings(res.data.bookings || []);
      setMyPostings(res.data.postings || []);
    } catch (err) {
      Alert.alert('Ride Share', err.message);
    }
  }

  async function searchRides() {
    try {
      const query = `?pickupStop=${encodeURIComponent(pickupStop)}&dropStop=${encodeURIComponent(dropStop)}`;
      const res = await api(`/ride-shares/posts${query}`);
      setRides(res.data || []);
    } catch (err) {
      Alert.alert('Search', err.message);
    }
  }

  async function postRide() {
    try {
      const body = {
        vehicleId,
        seatsAvailable: Number(seatsAvailable || 4),
        bookingMode,
        startTime,
        amenities: amenitiesText.split(',').map(s => s.trim()).filter(Boolean),
        verificationCriteria: {
          minVerifiedUsers: Number(minVerifiedUsers || 0)
        },
        driverDetails: {
          name: driverName,
          mobile: driverMobile,
          isSelf: isDriverSelf
        },
        stops: stopsList.map((s, i) => ({
          name: s.name,
          fareFromPrevious: Number(s.fareFromPrevious || 0)
        }))
      };
      const res = await api('/ride-shares/posts', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      Alert.alert('Ride Share', res.message);
      loadMyRideShareData();
      setSubTab('my_postings');
    } catch (err) {
      Alert.alert('Post Ride', err.message);
    }
  }

  async function bookRide(ride) {
    try {
      const body = {
        rideId: ride._id,
        pickupStop: pickupStop || ride.stops[0].name,
        dropStop: dropStop || ride.stops[ride.stops.length - 1].name,
        seatsBooked: Number(seatsBooked || 1),
        passengerDetails: {
          name: bookingPassName,
          mobile: bookingPassMobile,
          isSelf: isPassSelf
        }
      };
      const res = await api('/ride-shares/bookings', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      Alert.alert('Book Ride', res.message);
      setSelectedRide(null);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Book Ride', err.message);
    }
  }

  async function actionBooking(bookingId, status) {
    try {
      const res = await api(`/ride-shares/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      Alert.alert('Booking Action', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Booking Action', err.message);
    }
  }

  async function startRide(rideId) {
    try {
      const res = await api(`/ride-shares/posts/${rideId}/start`, { method: 'POST' });
      Alert.alert('Start Ride', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Start Ride', err.message);
    }
  }

  async function endRide(rideId) {
    try {
      const res = await api(`/ride-shares/posts/${rideId}/end`, { method: 'POST' });
      Alert.alert('End Ride', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('End Ride', err.message);
    }
  }

  async function passengerPickup(bookingId, pickedUp) {
    try {
      const res = await api(`/ride-shares/bookings/${bookingId}/pickup`, {
        method: 'PATCH',
        body: JSON.stringify({ pickedUp })
      });
      Alert.alert('Pickup', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Pickup', err.message);
    }
  }

  async function customerCompleteRide(bookingId) {
    try {
      const res = await api(`/ride-shares/bookings/${bookingId}/complete`, { method: 'POST' });
      Alert.alert('Complete', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Complete', err.message);
    }
  }

  async function adminForceComplete(bookingId) {
    try {
      const res = await api(`/ride-shares/bookings/${bookingId}/force-complete`, { method: 'POST' });
      Alert.alert('Admin complete', res.message);
      loadMyRideShareData();
    } catch (err) {
      Alert.alert('Admin complete', err.message);
    }
  }

  useEffect(() => {
    loadMyRideShareData();
    searchRides();
  }, []);

  return (
    <View style={{ gap: 12 }}>
      <Segment value={subTab} onChange={setSubTab} items={['search', 'my_postings', 'my_bookings']} />
      
      {subTab === 'search' && (
        <>
          <Panel title="Search Ride-Share">
            <Field placeholder="Pickup Stop" value={pickupStop} onChangeText={setPickupStop} />
            <Field placeholder="Drop Stop" value={dropStop} onChangeText={setDropStop} />
            <Button label="Find Rides" onPress={searchRides} />
          </Panel>

          {selectedRide ? (
            <Panel title={`Book Ride with ${selectedRide.ownerId?.name || 'Driver'}`}>
              <Field placeholder="Seats to book" keyboardType="numeric" value={seatsBooked} onChangeText={setSeatsBooked} />
              <Segment value={isPassSelf ? 'self' : 'other'} onChange={(val) => setIsPassSelf(val === 'self')} items={['self', 'other']} />
              {!isPassSelf && (
                <>
                  <Field placeholder="Passenger Name" value={bookingPassName} onChangeText={setBookingPassName} />
                  <Field placeholder="Passenger Mobile" value={bookingPassMobile} onChangeText={setBookingPassMobile} />
                </>
              )}
              <Button label="Confirm Seat Booking" onPress={() => bookRide(selectedRide)} />
              <Button label="Cancel" variant="secondary" onPress={() => setSelectedRide(null)} />
            </Panel>
          ) : (
            rides.map((ride) => (
              <View key={ride._id} style={styles.card}>
                <Text style={styles.cardTitle}>Stops: {ride.stops.map(s => s.name).join(' -> ')}</Text>
                <Text style={styles.caption}>Driver: {ride.driverDetails.name} ({ride.driverDetails.mobile})</Text>
                <Text style={styles.rowText}>Seats available: {ride.seatsAvailable} / {ride.totalSeats}</Text>
                <Text style={styles.rowText}>Time: {new Date(ride.startTime).toLocaleString()}</Text>
                <Text style={styles.rowText}>Amenities: {ride.amenities.join(', ')}</Text>
                <Text style={styles.price}>Stops Fare cumulative</Text>
                <Button label="Select Ride to Book" small onPress={() => setSelectedRide(ride)} />
              </View>
            ))
          )}
          {!rides.length && <Text style={styles.empty}>No matching rides found.</Text>}
        </>
      )}

      {subTab === 'my_postings' && (
        <>
          <Panel title="Post new Ride Share listing">
            <Field placeholder="Vehicle ID" value={vehicleId} onChangeText={setVehicleId} />
            <Field placeholder="Seats Available" keyboardType="numeric" value={seatsAvailable} onChangeText={setSeatsAvailable} />
            <Segment value={bookingMode} onChange={setBookingMode} items={['auto_confirm', 'manual_approval']} />
            <Field placeholder="Start Time ISO" value={startTime} onChangeText={setStartTime} />
            <Field placeholder="Amenities (comma separated)" value={amenitiesText} onChangeText={setAmenitiesText} />
            <Field placeholder="Min Verified Riders (0 for any)" keyboardType="numeric" value={minVerifiedUsers} onChangeText={setMinVerifiedUsers} />
            
            <Segment value={isDriverSelf ? 'driver_self' : 'driver_other'} onChange={(val) => setIsDriverSelf(val === 'driver_self')} items={['driver_self', 'driver_other']} />
            {!isDriverSelf && (
              <>
                <Field placeholder="Driver Name" value={driverName} onChangeText={setDriverName} />
                <Field placeholder="Driver Mobile" value={driverMobile} onChangeText={setDriverMobile} />
              </>
            )}

            <Text style={{ fontWeight: 'bold', marginTop: 8 }}>Stops pricing segments:</Text>
            {stopsList.map((stop, index) => (
              <View key={index} style={styles.grid2}>
                <Field placeholder={`Stop ${index + 1} Name`} style={{ flex: 2 }} value={stop.name} onChangeText={(val) => {
                  const copy = [...stopsList];
                  copy[index].name = val;
                  setStopsList(copy);
                }} />
                <Field placeholder="Fare from prev" keyboardType="numeric" style={{ flex: 1 }} value={String(stop.fareFromPrevious)} onChangeText={(val) => {
                  const copy = [...stopsList];
                  copy[index].fareFromPrevious = Number(val || 0);
                  setStopsList(copy);
                }} />
              </View>
            ))}
            <Button label="Add intermediate stop" small variant="secondary" onPress={() => setStopsList([...stopsList, { name: '', fareFromPrevious: 0 }])} />
            <Button label="Create Ride Listing" onPress={postRide} />
          </Panel>

          <Panel title="My Posted Rides">
            {myPostings.map((post) => (
              <View key={post._id} style={styles.card}>
                <Text style={styles.cardTitle}>{post.stops.map(s => s.name).join(' -> ')}</Text>
                <Text style={styles.caption}>Status: {post.status} | Seats left: {post.seatsAvailable}</Text>
                
                {post.status === 'pending' && (
                  <Button label="Start Ride" small onPress={() => startRide(post._id)} />
                )}
                {post.status === 'started' && (
                  <Button label="Complete/End Ride" small onPress={() => endRide(post._id)} />
                )}
              </View>
            ))}
            {!myPostings.length && <Text style={styles.empty}>No postings created yet.</Text>}
          </Panel>
        </>
      )}

      {subTab === 'my_bookings' && (
        <>
          <Panel title="My Seats Bookings">
            {myBookings.map((booking) => (
              <View key={booking._id} style={styles.card}>
                <Text style={styles.cardTitle}>{booking.pickupStop} to {booking.dropStop}</Text>
                <Text style={styles.caption}>Booking status: {booking.status}</Text>
                <Text style={styles.rowText}>Seats booked: {booking.seatsBooked} | Fare: Rs {booking.fare}</Text>
                <Text style={styles.rowText}>Passenger: {booking.passengerDetails?.name} ({booking.passengerDetails?.mobile})</Text>

                {booking.status === 'pending' && (
                  <View style={styles.row}>
                    <Button label="Approve (Owner)" small onPress={() => actionBooking(booking._id, 'accepted')} />
                    <Button label="Reject (Owner)" small variant="secondary" onPress={() => actionBooking(booking._id, 'rejected')} />
                  </View>
                )}

                {['pending', 'confirmed', 'accepted'].includes(booking.status) && (
                  <Button label="Cancel Ride" small variant="secondary" onPress={() => actionBooking(booking._id, 'cancelled')} />
                )}

                {booking.status === 'confirmed' && (
                  <Button label="Mark Picked Up (Owner)" small onPress={() => passengerPickup(booking._id, true)} />
                )}

                {booking.status === 'picked_up' && (
                  <Button label="Mark Complete (Rider)" small onPress={() => customerCompleteRide(booking._id)} />
                )}

                {booking.status !== 'completed' && user.role === 'admin' && (
                  <Button label="Force Complete (Admin)" small variant="secondary" onPress={() => adminForceComplete(booking._id)} />
                )}
              </View>
            ))}
            {!myBookings.length && <Text style={styles.empty}>No bookings found.</Text>}
          </Panel>
        </>
      )}
    </View>
  );
}

function TransportRequestScreen() {
  const [subTab, setSubTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [requestId, setRequestId] = useState('');
  const [offer, setOffer] = useState({ vehicleId: '', amount: '', tokenAmount: '', features: 'AC, Music, Pet allowed', note: '' });
  const [form, setForm] = useState({
    serviceType: 'cab',
    pickupLocation: '',
    dropLocation: '',
    pickupDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    returnDate: '',
    passengers: '1',
    requestedFeatures: 'AC, Music',
    budget: '',
    note: ''
  });

  async function loadRequests() {
    try {
      const [openRes, mineRes] = await Promise.all([
        api(`/transport-requests?serviceType=${form.serviceType}&status=open`),
        api('/transport-requests/mine')
      ]);
      setRequests(openRes.data || []);
      setMyRequests(mineRes.data || []);
    } catch (err) {
      Alert.alert('Cab Offers', err.message);
    }
  }

  async function createRequest() {
    try {
      const res = await api('/transport-requests', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          passengers: Number(form.passengers || 1),
          budget: Number(form.budget || 0),
          requestedFeatures: form.requestedFeatures.split(',').map(s => s.trim()).filter(Boolean)
        })
      });
      Alert.alert('Request', res.message);
      setRequestId(res.data._id);
      loadRequests();
    } catch (err) {
      Alert.alert('Request', err.message);
    }
  }

  async function sendOffer(id) {
    try {
      const res = await api(`/transport-requests/${id}/offers`, {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: offer.vehicleId || undefined,
          amount: Number(offer.amount || 0),
          tokenAmount: Number(offer.tokenAmount || 0),
          features: offer.features.split(',').map(s => s.trim()).filter(Boolean),
          note: offer.note
        })
      });
      Alert.alert('Offer', res.message);
      loadRequests();
    } catch (err) {
      Alert.alert('Offer', err.message);
    }
  }

  async function acceptOffer(id, offerId) {
    try {
      const res = await api(`/transport-requests/${id}/offers/${offerId}/accept`, { method: 'PATCH', body: JSON.stringify({}) });
      Alert.alert('Offer', res.message);
      loadRequests();
    } catch (err) {
      Alert.alert('Offer', err.message);
    }
  }

  async function loadCompetitors(id) {
    try {
      const res = await api(`/transport-requests/${id}/offers/competitors`);
      Alert.alert('Competing Offers', `${res.data.length} offers visible after unlock.`);
    } catch (err) {
      Alert.alert('Competing Offers', err.message);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  return (
    <View style={{ gap: 12 }}>
      <Segment value={subTab} onChange={setSubTab} items={['requests', 'my_requests']} />
      {subTab === 'requests' && (
        <>
          <Panel title="Create Cab / Transport Request">
            <Segment value={form.serviceType} onChange={(serviceType) => setForm({ ...form, serviceType })} items={['cab', 'transport', 'travel_partner']} />
            <Field placeholder="Pickup location" value={form.pickupLocation} onChangeText={(pickupLocation) => setForm({ ...form, pickupLocation })} />
            <Field placeholder="Drop location" value={form.dropLocation} onChangeText={(dropLocation) => setForm({ ...form, dropLocation })} />
            <Field placeholder="Pickup date ISO" value={form.pickupDate} onChangeText={(pickupDate) => setForm({ ...form, pickupDate })} />
            <Field placeholder="Return date optional" value={form.returnDate} onChangeText={(returnDate) => setForm({ ...form, returnDate })} />
            <View style={styles.grid2}>
              <Field placeholder="Passengers" keyboardType="numeric" value={form.passengers} onChangeText={(passengers) => setForm({ ...form, passengers })} />
              <Field placeholder="Budget" keyboardType="numeric" value={form.budget} onChangeText={(budget) => setForm({ ...form, budget })} />
            </View>
            <Field placeholder="Needed features" value={form.requestedFeatures} onChangeText={(requestedFeatures) => setForm({ ...form, requestedFeatures })} />
            <Field placeholder="Note" value={form.note} onChangeText={(note) => setForm({ ...form, note })} />
            <Button label="Publish Request" onPress={createRequest} disabled={!form.pickupLocation || !form.dropLocation} />
            <Button label="Refresh Requests" variant="secondary" onPress={loadRequests} />
          </Panel>
          <Panel title="Owner Offer Form">
            <Field placeholder="Vehicle ID optional" value={offer.vehicleId} onChangeText={(vehicleId) => setOffer({ ...offer, vehicleId })} />
            <View style={styles.grid2}>
              <Field placeholder="Offer amount" keyboardType="numeric" value={offer.amount} onChangeText={(amount) => setOffer({ ...offer, amount })} />
              <Field placeholder="Token amount" keyboardType="numeric" value={offer.tokenAmount} onChangeText={(tokenAmount) => setOffer({ ...offer, tokenAmount })} />
            </View>
            <Field placeholder="Features offered" value={offer.features} onChangeText={(features) => setOffer({ ...offer, features })} />
            <Field placeholder="Offer note" value={offer.note} onChangeText={(note) => setOffer({ ...offer, note })} />
            <Field placeholder="Request ID for offer" value={requestId} onChangeText={setRequestId} />
            <Button label="Send Offer" onPress={() => sendOffer(requestId)} disabled={!requestId || !offer.amount} />
          </Panel>
          {requests.map((item) => <TransportRequestCard key={item._id} item={item} onOffer={() => setRequestId(item._id)} onAccept={acceptOffer} onCompetitors={loadCompetitors} />)}
          {!requests.length && <Text style={styles.empty}>Cab, transport aur travel partner requests yahan dikhenge.</Text>}
        </>
      )}
      {subTab === 'my_requests' && (
        <Panel title="My Requests & Offers">
          <Button label="Refresh Mine" onPress={loadRequests} />
          {myRequests.map((item) => <TransportRequestCard key={item._id} item={item} onOffer={() => setRequestId(item._id)} onAccept={acceptOffer} onCompetitors={loadCompetitors} />)}
          {!myRequests.length && <Text style={styles.empty}>Aapki requests/offers yahan dikhenge.</Text>}
        </Panel>
      )}
    </View>
  );
}

function TransportRequestCard({ item, onOffer, onAccept, onCompetitors }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.pickupLocation} to {item.dropLocation}</Text>
      <Text style={styles.caption}>{item.requestId} - {item.serviceType} - {item.status}</Text>
      <Text style={styles.rowText}>Pickup: {new Date(item.pickupDate).toLocaleString()}</Text>
      <Text style={styles.rowText}>Need: {(item.requestedFeatures || []).join(', ') || '-'}</Text>
      <Text style={styles.price}>Budget Rs {item.budget || 0}</Text>
      <View style={styles.row}>
        <Button label="Use ID" small onPress={onOffer} />
        <Button label="View Competing Offers" small variant="secondary" onPress={() => onCompetitors(item._id)} />
      </View>
      {(item.offers || []).map((offerItem) => (
        <View key={offerItem._id} style={styles.offerBox}>
          <Text style={styles.miniTitle}>Rs {offerItem.amount} | Token Rs {offerItem.tokenAmount || 0}</Text>
          <Text style={styles.caption}>{offerItem.ownerId?.name || 'Owner'} - {offerItem.status}</Text>
          <Text style={styles.rowText}>{(offerItem.features || []).join(', ')}</Text>
          {offerItem.status === 'sent' && <Button label="Select This Offer" small onPress={() => onAccept(item._id, offerItem._id)} />}
        </View>
      ))}
    </View>
  );
}

function SaleListingScreen({ user }) {
  const [listings, setListings] = useState([]);
  const [mine, setMine] = useState([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState({
    title: '',
    brand: '',
    model: '',
    year: '',
    fuelType: '',
    kmDriven: '',
    expectedPrice: '',
    city: '',
    district: '',
    contactMobile: user.mobile || '',
    imageUrl: '',
    description: ''
  });

  async function loadSales() {
    try {
      const query = filter ? `?district=${encodeURIComponent(filter)}` : '';
      const [listRes, mineRes] = await Promise.all([api(`/sale-listings${query}`), api('/sale-listings/mine')]);
      setListings(listRes.data || []);
      setMine(mineRes.data || []);
    } catch (err) {
      Alert.alert('Sales', err.message);
    }
  }

  async function publishListing() {
    try {
      const res = await api('/sale-listings', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          year: Number(form.year || 0),
          kmDriven: Number(form.kmDriven || 0),
          expectedPrice: Number(form.expectedPrice || 0),
          images: form.imageUrl ? [form.imageUrl] : []
        })
      });
      Alert.alert('Sales', res.message);
      loadSales();
    } catch (err) {
      Alert.alert('Sales', err.message);
    }
  }

  async function markSold(id) {
    try {
      const res = await api(`/sale-listings/${id}/sold`, { method: 'PATCH', body: JSON.stringify({}) });
      Alert.alert('Sales', res.message);
      loadSales();
    } catch (err) {
      Alert.alert('Sales', err.message);
    }
  }

  useEffect(() => {
    loadSales();
  }, []);

  return (
    <View style={{ gap: 12 }}>
      <Panel title="Sell Your Car">
        <Field placeholder="Title" value={form.title} onChangeText={(title) => setForm({ ...form, title })} />
        <View style={styles.grid2}>
          <Field placeholder="Brand" value={form.brand} onChangeText={(brand) => setForm({ ...form, brand })} />
          <Field placeholder="Model" value={form.model} onChangeText={(model) => setForm({ ...form, model })} />
        </View>
        <View style={styles.grid2}>
          <Field placeholder="Year" keyboardType="numeric" value={form.year} onChangeText={(year) => setForm({ ...form, year })} />
          <Field placeholder="Fuel" value={form.fuelType} onChangeText={(fuelType) => setForm({ ...form, fuelType })} />
        </View>
        <View style={styles.grid2}>
          <Field placeholder="KM driven" keyboardType="numeric" value={form.kmDriven} onChangeText={(kmDriven) => setForm({ ...form, kmDriven })} />
          <Field placeholder="Expected price" keyboardType="numeric" value={form.expectedPrice} onChangeText={(expectedPrice) => setForm({ ...form, expectedPrice })} />
        </View>
        <View style={styles.grid2}>
          <Field placeholder="City" value={form.city} onChangeText={(city) => setForm({ ...form, city })} />
          <Field placeholder="District" value={form.district} onChangeText={(district) => setForm({ ...form, district })} />
        </View>
        <Field placeholder="Contact mobile" value={form.contactMobile} onChangeText={(contactMobile) => setForm({ ...form, contactMobile })} />
        <Field placeholder="Image URL optional" value={form.imageUrl} onChangeText={(imageUrl) => setForm({ ...form, imageUrl })} />
        <Field placeholder="Description" value={form.description} onChangeText={(description) => setForm({ ...form, description })} />
        <Button label="Publish Sale Listing" onPress={publishListing} disabled={!form.title || !form.expectedPrice || !form.contactMobile} />
      </Panel>
      <Panel title="Browse Sale Listings">
        <Field placeholder="Filter district" value={filter} onChangeText={setFilter} />
        <Button label="Search Sale Cars" onPress={loadSales} />
        {listings.map((item) => <SaleCard key={item._id} item={item} />)}
        {!listings.length && <Text style={styles.empty}>Sale listings yahan dikhenge.</Text>}
      </Panel>
      <Panel title="My Sale Listings">
        {mine.map((item) => (
          <SaleCard key={item._id} item={item}>
            {item.status === 'active' && <Button label="Mark Sold Out" small variant="secondary" onPress={() => markSold(item._id)} />}
          </SaleCard>
        ))}
        {!mine.length && <Text style={styles.empty}>Aapki listings yahan dikhenge.</Text>}
      </Panel>
    </View>
  );
}

function SaleCard({ item, children }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.caption}>{item.brand} {item.model} | {item.city || '-'}, {item.district || '-'}</Text>
      <Text style={styles.rowText}>{item.year || '-'} | {item.fuelType || '-'} | {item.kmDriven || 0} KM</Text>
      <Text style={styles.price}>Rs {item.expectedPrice}</Text>
      <Text style={styles.rowText}>Call: {item.contactMobile}</Text>
      <Text style={styles.caption}>{item.status}</Text>
      {children}
    </View>
  );
}

function Panel({ title, children }) {
  return <View style={styles.panel}><Text style={styles.panelTitle}>{title}</Text>{children}</View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  splash: { flex: 1, backgroundColor: colors.ink },
  splashVideo: { ...StyleSheet.absoluteFillObject },
  auth: { padding: 24, justifyContent: 'center', minHeight: '100%' },
  logo: { width: 104, height: 104, borderRadius: 8, alignSelf: 'center', marginBottom: 16, borderWidth: 1, borderColor: colors.chrome },
  brand: { fontSize: 34, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  sub: { color: colors.muted, textAlign: 'center', marginBottom: 24 },
  sectionLabel: { color: colors.darkRed, fontWeight: '800', marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: colors.ink, borderBottomWidth: 3, borderColor: colors.red },
  headerText: { flex: 1 },
  headerLogo: { width: 44, height: 44, borderRadius: 6, borderWidth: 1, borderColor: colors.chrome },
  title: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  caption: { color: colors.muted, marginTop: 2, fontSize: 12 },
  tabs: { backgroundColor: colors.panel, borderBottomWidth: 1, borderColor: colors.line, maxHeight: 52 },
  tabsInner: { paddingHorizontal: 8, paddingVertical: 7, gap: 8 },
  tab: { minWidth: 76, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 10 },
  tabActive: { backgroundColor: colors.red, borderColor: colors.red },
  tabText: { color: colors.muted, fontSize: 12, textTransform: 'capitalize' },
  tabTextActive: { color: 'white', fontWeight: '800' },
  body: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  input: { flex: 1, minWidth: 130, minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 14, backgroundColor: colors.panel, color: colors.ink, marginBottom: 10 },
  button: { minHeight: 48, borderRadius: 8, backgroundColor: colors.darkRed, alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingHorizontal: 12, shadowColor: colors.ink, shadowOpacity: 0.2, shadowRadius: 3, elevation: 2 },
  buttonSmall: { flexGrow: 1, flexShrink: 1, minWidth: 120, minHeight: 42 },
  buttonSecondary: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.red, shadowOpacity: 0, elevation: 0 },
  buttonDisabled: { backgroundColor: colors.line, borderColor: colors.line },
  buttonText: { color: 'white', fontWeight: '900', textAlign: 'center' },
  buttonTextSecondary: { color: colors.darkRed },
  buttonTextDisabled: { color: colors.muted },
  segment: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  segmentBtn: { minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, flexGrow: 1, flexShrink: 1, minWidth: 96 },
  segmentActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  segmentText: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  segmentTextActive: { color: '#FFFFFF', fontWeight: '800' },
  panel: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 14, marginBottom: 12, borderTopWidth: 3, borderTopColor: colors.red },
  panelTitle: { fontSize: 18, color: colors.ink, fontWeight: '900', marginBottom: 12 },
  card: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 14, marginBottom: 12 },
  cardActive: { borderColor: colors.green, borderWidth: 2 },
  cardTitle: { color: colors.ink, fontWeight: '900', fontSize: 17 },
  rowText: { color: colors.ink, marginTop: 8, fontSize: 12 },
  price: { color: colors.darkRed, fontWeight: '900', marginTop: 10, fontSize: 18 },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'stretch' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  selected: { backgroundColor: colors.errorBg, borderColor: colors.red, borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 12 },
  selectedTitle: { color: colors.darkRed, fontWeight: '900', fontSize: 16 },
  metrics: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  metric: { flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 10, backgroundColor: colors.bg },
  metricValue: { color: colors.ink, fontWeight: '900', fontSize: 16 },
  metricLabel: { color: colors.muted, fontSize: 11, marginTop: 3 },
  miniRow: { borderTopWidth: 1, borderColor: colors.line, paddingVertical: 10 },
  miniTitle: { color: colors.ink, fontWeight: '700' },
  miniValue: { color: colors.muted, marginTop: 3, flexWrap: 'wrap' },
  scoreBox: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 20, backgroundColor: colors.bg },
  score: { fontSize: 44, color: colors.green, fontWeight: '900' },
  offerBox: { borderTopWidth: 1, borderColor: colors.line, marginTop: 10, paddingTop: 10 },
  warningText: { color: colors.accentRed, fontWeight: '800', marginTop: 8 }
});
