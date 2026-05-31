import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert, FlatList } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { saveDataItem, initStorage, loadDataItems, deleteDataItem } from './services/dataService';
import { checkServerAvailability, uploadProfilesToServer, prepareProfilesForUpload } from './services/apiService';
import { SERVER_CONFIG } from '../../../constants/serverConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from "@react-native-community/netinfo";



const ZONES = ['Zone 1','Zone 2','Zone 3','Zone 4','Zone 5','Zone 6','Zone 7'];
const RELATIONSHIP_OPTIONS = [
  'Head','Adopted Daughter','Adopted Son','Auntie','Brother','Brother-in-Law','Cousin','Daughter','Daughter-in-law',
  'Father','Father-in-law','Friend','Granddaughter','Granddaughter-in-law','Grandfather','Grandmother',
  'Grandson','Grandson-in-law','House Maid/helper','Mother','Mother-in-law','Nephew','Niece','Partner',
  'Sister','Sister-in-law','Son','Son-in-law','Spouse','Stepbrother','Stepdaughter','Stepdaughter-in-law',
  'Stepfather','Stepmother','Stepgranddaughter','Stepgranddaughter-in-law','Stepgrandson','Stepgrandson-in-law',
  'Stepsister','Stepson','Stepson-in-law','Tenant','Uncle','Others'
];
// Note: Head is in the list but will be disabled/non-editable for non-head members
const RELIGION_OPTIONS = [
  'Roman Catholic','Baptist','Born Again','Christian','Iglesia ni Cristo','Islam','Jehovah\'s Witness',
  'Protestant','Seventh Day Adventist','Others'
];

function Dropdown({ label, options, value, onChange, placeholder, disabled = false }) {
  const [open, setOpen] = useState(false);
  const display = value ? value : placeholder || `Select ${label}`;
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={[styles.dropdown, disabled && styles.dropdownDisabled]} onPress={() => !disabled && setOpen(!open)}>
        <Text style={value ? styles.dropdownSelected : styles.dropdownPlaceholder}>
          {display}
        </Text>
        <Text style={styles.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && !disabled && (
        <View style={styles.dropdownList}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={styles.dropdownItem}
              onPress={() => { onChange(opt); setOpen(false); }}
            >
              <Text style={[styles.dropdownItemText, value === opt && styles.dropdownItemActive]}>
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default function ProfilingScreen() {
  const [activeTab, setActiveTab] = useState('home');
  const router = useRouter();
  const [zone, setZone] = useState('');
  const [householdCount, setHouseholdCount] = useState(1); // Number of families/households
  const [families, setFamilies] = useState([{
    head: {
      firstName: '',
      lastName: '',
      middleName: '',
      birthDate: '',
      religion: '',
      contactNumber: ''
    },
    members: [] // additional members beyond head
  }]); // Array of households/families
  const [isSaving, setIsSaving] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null); // for list tab zone filter
  const [listView, setListView] = useState('zones');
  const [selectedHousehold, setSelectedHousehold] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [addForm, setAddForm] = useState({
  firstName: '', lastName: '', middleName: '',
  birthDate: '', relationship: '', religion: ''
  });

  // Settings tab states
  const [networkStatus, setNetworkStatus] = useState('unknown'); // 'online', 'offline', 'unknown'
  const [serverStatus, setServerStatus] = useState('unknown'); // 'available', 'unavailable', 'unknown', 'checking'
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null); // {success: boolean, message: string}

  // Settings tab states
  const [networkStatus, setNetworkStatus] = useState('unknown'); // 'online', 'offline', 'unknown'
  const [serverStatus, setServerStatus] = useState('unknown'); // 'available', 'unavailable', 'unknown', 'checking'
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null); // {success: boolean, message: string}

  // Initialize families array when householdCount changes
  useEffect(() => {
    setFamilies(Array(householdCount).fill({
      head: {
        firstName: '',
        lastName: '',
        middleName: '',
        birthDate: '',
        religion: '',
        contactNumber: ''
      },
      members: []
    }));
  }, [householdCount]);

  // Load profiles when component mounts or when switching to list tab
  useEffect(() => {
    if (activeTab === 'list') {
      loadProfiles();
    }
  }, [activeTab]);

  // Network status monitoring
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setNetworkStatus(state.isConnected ? 'online' : 'offline');
      // When we go online, check server availability
      if (state.isConnected) {
        checkServerStatus();
      } else {
        setServerStatus('unknown');
      }
    });

    // Initial check
    NetInfo.fetch().then(state => {
      setNetworkStatus(state.isConnected ? 'online' : 'offline');
      if (state.isConnected) {
        checkServerStatus();
      }
    });

    return unsubscribe;
  }, []);

  // Function to check server status
  const checkServerStatus = async () => {
    setServerStatus('checking');
    try {
      const isAvailable = await checkServerAvailability();
      setServerStatus(isAvailable ? 'available' : 'unavailable');
    } catch (error) {
      console.error('Failed to check server status:', error);
      setServerStatus('unavailable');
    }
  };

  // Network status monitoring
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setNetworkStatus(state.isConnected ? 'online' : 'offline');
      // When we go online, check server availability
      if (state.isConnected) {
        checkServerStatus();
      } else {
        setServerStatus('unknown');
      }
    });

    // Initial check
    NetInfo.fetch().then(state => {
      setNetworkStatus(state.isConnected ? 'online' : 'offline');
      if (state.isConnected) {
        checkServerStatus();
      }
    });

    return unsubscribe;
  }, []);

  // Function to check server status
  const checkServerStatus = async () => {
    setServerStatus('checking');
    try {
      const isAvailable = await checkServerAvailability();
      setServerStatus(isAvailable ? 'available' : 'unavailable');
    } catch (error) {
      console.error('Failed to check server status:', error);
      setServerStatus('unavailable');
    }
  };

  const loadProfiles = async () => {
    setIsLoading(true);
    try {
      await initStorage();
      const data = await loadDataItems();
      setProfiles(data);
    } catch (error) {
      console.error('Failed to load profiles:', error);
      Alert.alert('Error', 'Failed to load profiles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteProfile = async (id) => {
    try {
      await deleteDataItem(id);
      await loadProfiles(); // Reload the list after deletion
      Alert.alert('Success', 'Profile deleted successfully');
    } catch (error) {
      console.error('Failed to delete profile:', error);
      Alert.alert('Error', 'Failed to delete profile');
    }
  };

  const calculateAge = (birthDateString) => {
    if (!birthDateString) return '';
    const birthDate = new Date(birthDateString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  // Update helpers for head fields
  const updateHeadField = (familyIndex, field) => (value) => {
    setFamilies(prev => {
      const newFamilies = [...prev];
      newFamilies[familyIndex] = {
        ...newFamilies[familyIndex],
        head: {
          ...newFamilies[familyIndex].head,
          [field]: value
        }
      };
      return newFamilies;
    });
  };

  // Update helpers for member fields
  const updateMemberField = (familyIndex, memberIndex, field) => (value) => {
    setFamilies(prev => {
      const newFamilies = [...prev];
      newFamilies[familyIndex] = {
        ...newFamilies[familyIndex],
        members: [
          ...newFamilies[familyIndex].members.slice(0, memberIndex),
          {
            ...newFamilies[familyIndex].members[memberIndex],
            [field]: value
          },
          ...newFamilies[familyIndex].members.slice(memberIndex + 1)
        ]
      };
      return newFamilies;
    });
  };

  // Update zone
  const handleZoneChange = (value) => setZone(value);

  // Update household count (number of families)
  const handleHouseholdCountChange = (text) => {
    const count = Math.max(1, parseInt(text) || 1);
    setHouseholdCount(count);
  };

  // Add resident to family
  const addResidentToFamily = (familyIndex) => {
    setFamilies(prev => {
      const newFamilies = [...prev];
      newFamilies[familyIndex] = {
        ...newFamilies[familyIndex],
        members: [
          ...newFamilies[familyIndex].members,
          {
            firstName: '',
            lastName: '',
            middleName: '',
            birthDate: '',
            relationship: '',
            religion: ''
          }
        ]
      };
      return newFamilies;
    });
  };

  const handleSaveProfile = async () => {
    // Validation: zone required
    if (!zone) {
      Alert.alert('Validation Error', 'Please select Zone.');
      return;
    }

    setIsSaving(true);
    try {
      await initStorage();

      // Save each family/household
      for (let f = 0; f < families.length; f++) {
        const family = families[f];
        const householdId = `${zone}-${Date.now()}-${f}`;
        const savedAt = new Date().toISOString();

        // Save head
        const head = family.head;
        if (head.firstName && head.lastName && head.birthDate) {
          const headItem = {
            id: `${householdId}-H-0`,
            zone,
            householdId,
            firstName: head.firstName,
            lastName: head.lastName,
            middleName: head.middleName || '',
            birthDate: head.birthDate,
            age: calculateAge(head.birthDate),
            relationship: 'Head',
            religion: head.religion || '',
            contactNumber: head.contactNumber || '',
            savedAt,
          };
          await saveDataItem(headItem);
        }

        // Save additional members
        for (let m = 0; m < family.members.length; m++) {
          const member = family.members[m];
          // Skip if empty (not filled out)
          if (!member.firstName && !member.lastName && !member.birthDate) continue;

          // Validate required fields
          if (!member.firstName || !member.lastName || !member.birthDate) {
            Alert.alert('Validation Error', `Family ${f + 1}, Member ${m + 1}: Please fill in First Name, Last Name, and Birthdate.`);
            return;
          }

          const memberItem = {
            id: `${householdId}-M-${m}`,
            zone,
            householdId,
            firstName: member.firstName,
            lastName: member.lastName,
            middleName: member.middleName || '',
            birthDate: member.birthDate,
            age: calculateAge(member.birthDate),
            relationship: member.relationship || '',
            religion: member.religion || '',
            contactNumber: '', // Only head has contact number
            savedAt,
          };
          await saveDataItem(memberItem);
        }
      }

      Alert.alert('Success', `All household profiles saved successfully!`);
      // Reset form to initial state
      setZone('');
      setHouseholdCount(1);
      setFamilies([{
        head: {
          firstName: '',
          lastName: '',
          middleName: '',
          birthDate: '',
          religion: '',
          contactNumber: ''
        },
        members: []
      }]);
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => router.replace('/');

  const handleEditMember = (member) => {
  setEditingMember(member);
  setEditForm({ ...member });
  setListView('edit');
};

const handleSaveEdit = async () => {
  try {
    const all = await loadDataItems();
    const updated = all.map(item =>
      item.id === editForm.id
        ? { ...editForm, age: calculateAge(editForm.birthDate) }
        : item
    );
    await AsyncStorage.setItem('profiles', JSON.stringify(updated));
    await loadProfiles();
    const refreshed = updated.filter(p => p.householdId === selectedHousehold);
    setSelectedHousehold(editForm.householdId);
    setListView('detail');
    Alert.alert('Success', 'Member updated successfully!');
  } catch (e) {
    Alert.alert('Error', 'Failed to update member.');
  }
};

const handleDeleteMember = async (memberId) => {
  try {
    const all = await loadDataItems();
    const updated = all.filter(item => item.id !== memberId);
    await AsyncStorage.setItem('profiles', JSON.stringify(updated));
    await loadProfiles();
    setListView('detail');
    Alert.alert('Success', 'Member deleted.');
  } catch (e) {
    Alert.alert('Error', 'Failed to delete member.');
  }
};

  const handleAddMember = async () => {
    if (!addForm.firstName || !addForm.lastName || !addForm.birthDate) {
      Alert.alert('Validation Error', 'Please fill in First Name, Last Name, and Birthdate.');
      return;
    }
    try {
      const newMember = {
        ...addForm,
        id: `${selectedHousehold}-M-${Date.now()}`,
        householdId: selectedHousehold,
        zone: profiles.find(p => p.householdId === selectedHousehold)?.zone || '',
        age: calculateAge(addForm.birthDate),
        savedAt: new Date().toISOString(),
      };
      await saveDataItem(newMember);
      await loadProfiles();
      setAddForm({ firstName: '', lastName: '', middleName: '', birthDate: '', relationship: '', religion: '' });
      setListView('detail');
      Alert.alert('Success', 'Member added successfully!');
    } catch (e) {
      Alert.alert('Error', 'Failed to add member.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tampadong Household Gathering Tool</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === 'home' && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Welcome 👋</Text>
            <Text style={styles.panelSub}>Start collecting household data for Barangay Tampadong.</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveTab('profiling')}>
              <Text style={styles.primaryBtnText}>Start Household Profiling</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'profiling' && (
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Household Information</Text>

            {/* Zone Selection */}
            <View style={styles.inputGroup}>
              <Dropdown
                label="Zone (1-7)"
                options={ZONES}
                value={zone}
                onChange={handleZoneChange}
                placeholder="Select Zone"
              />
            </View>

            {/* HouseHold Head */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>HouseHold Head Information</Text>
            </View>
            {/* Head Name Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Enter first name"
                placeholderTextColor="#64748b"
                value={families[0].head.firstName}
                onChangeText={updateHeadField(0, 'firstName')}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Enter last name"
                placeholderTextColor="#64748b"
                value={families[0].head.lastName}
                onChangeText={updateHeadField(0, 'lastName')}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Middle Name <Text style={styles.optional}>(Optional)</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Enter middle name"
                placeholderTextColor="#64748b"
                value={families[0].head.middleName}
                onChangeText={updateHeadField(0, 'middleName')}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Birthdate <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#64748b"
                  value={families[0].head.birthDate}
                  onChangeText={updateHeadField(0, 'birthDate')}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Age</Text>
                <View style={[styles.input, styles.disabledInput]}>
                  <Text style={styles.disabledText}>{calculateAge(families[0].head.birthDate) || '—'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Dropdown
                label="Religion"
                options={RELIGION_OPTIONS}
                value={families[0].head.religion}
                onChange={updateHeadField(0, 'religion')}
                placeholder="Select Religion"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter contact number"
                placeholderTextColor="#64748b"
                value={families[0].head.contactNumber}
                onChangeText={updateHeadField(0, 'contactNumber')}
              />
            </View>

            {/* Number of Families in Household */}
            <View style={styles.inputGroup}>
              <Dropdown
                label="Number of Families in Household"
                options={Array.from({length: 10}, (_, i) => (i + 1).toString())} // 1-10
                value={householdCount.toString()}
                onChange={handleHouseholdCountChange}
                placeholder="Select count"
              />
            </View>

            {/* Families List */}
            {families.map((family, familyIndex) => (
              <View key={familyIndex} style={styles.familyCard}>
                <Text style={styles.familyTitle}>Family {familyIndex + 1}</Text>

                {/* Additional Members (beyond head) */}
                {family.members.map((member, memberIndex) => (
                  <View key={memberIndex} style={styles.memberCard}>
                    <Text style={styles.memberTitle}>Member {memberIndex + 1}</Text>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter first name"
                        placeholderTextColor="#64748b"
                        value={member.firstName}
                        onChangeText={updateMemberField(familyIndex, memberIndex, 'firstName')}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter last name"
                        placeholderTextColor="#64748b"
                        value={member.lastName}
                        onChangeText={updateMemberField(familyIndex, memberIndex, 'lastName')}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Middle Name <Text style={styles.optional}>(Optional)</Text></Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter middle name"
                        placeholderTextColor="#64748b"
                        value={member.middleName}
                        onChangeText={updateMemberField(familyIndex, memberIndex, 'middleName')}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                        <Text style={styles.label}>Birthdate <Text style={styles.required}>*</Text></Text>
                        <TextInput
                          style={styles.input}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#64748b"
                          value={member.birthDate}
                          onChangeText={updateMemberField(familyIndex, memberIndex, 'birthDate')}
                        />
                      </View>
                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={styles.label}>Age</Text>
                        <View style={[styles.input, styles.disabledInput]}>
                          <Text style={styles.disabledText}>{calculateAge(member.birthDate) || '—'}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.inputGroup}>
                      <Dropdown
                        label="Relationship to Head"
                        options={RELATIONSHIP_OPTIONS}
                        value={member.relationship}
                        onChange={updateMemberField(familyIndex, memberIndex, 'relationship')}
                        placeholder="Select Relationship"
                        // Disable Head option for non-head members
                        disabled={member.relationship === 'Head'}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Dropdown
                        label="Religion"
                        options={RELIGION_OPTIONS}
                        value={member.religion}
                        onChange={updateMemberField(familyIndex, memberIndex, 'religion')}
                        placeholder="Select Religion"
                      />
                    </View>
                  </View>
                ))}

                {/* Add Resident Button */}
                <TouchableOpacity
                  style={styles.addResidentBtn}
                  onPress={() => addResidentToFamily(familyIndex)}
                >
                  <Text style={styles.addResidentBtnText}>+ Add Resident</Text>
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity
              style={[styles.primaryBtn, isSaving && styles.primaryBtnDisabled]}
              onPress={handleSaveProfile}
              disabled={isSaving}
            >
              <Text style={styles.primaryBtnText}>{isSaving ? 'Saving...' : 'Save Profile'}</Text>
            </TouchableOpacity>

            <View style={{ height: 30 }} />
          </ScrollView>
        )}

        {activeTab === 'list' && (
  <View style={{ flex: 1 }}>

    {/* ZONES VIEW */}
    {listView === 'zones' && (
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Saved Profiles</Text>
        {isLoading ? (
          <Text style={styles.emptyText}>Loading...</Text>
        ) : (
          <ScrollView>
            {[1,2,3,4,5,6,7].map(zoneNum => {
              const zoneProfiles = profiles.filter(p => p.zone === `Zone ${zoneNum}`);
              const householdIds = [...new Set(zoneProfiles.map(p => p.householdId))];
              return (
                <TouchableOpacity
                  key={zoneNum}
                  style={styles.zoneButton}
                  onPress={() => { setSelectedZone(zoneNum); setListView('households'); }}
                >
                  <Text style={styles.zoneButtonText}>Zone {zoneNum}</Text>
                  <Text style={styles.zoneButtonCount}>{householdIds.length} household(s)</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    )}

    {/* HOUSEHOLDS VIEW */}
    {listView === 'households' && (
      <View style={{ flex: 1 }}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setListView('zones')}>
          <Text style={styles.backBtnText}>← Back to Zones</Text>
        </TouchableOpacity>
        <Text style={styles.sectionTitle}>Zone {selectedZone} Households</Text>
        <ScrollView>
          {(() => {
            const zoneProfiles = profiles.filter(p => p.zone === `Zone ${selectedZone}`);
            const householdIds = [...new Set(zoneProfiles.map(p => p.householdId))];
            if (householdIds.length === 0) {
              return <Text style={styles.emptyText}>No households in this zone.</Text>;
            }
            return householdIds.map(hid => {
              const members = zoneProfiles.filter(p => p.householdId === hid);
              const head = members.find(m => m.relationship === 'Head') || members[0];
              return (
                <View key={hid} style={styles.householdCard}>
                  <TouchableOpacity onPress={() => { setSelectedHousehold(hid); setListView('detail'); }}>
                    <Text style={styles.profileName}>{head?.firstName} {head?.lastName}</Text>
                    <Text style={styles.profileDetails}>{members.length} member(s) • Tap to view</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() =>
                      Alert.alert('Delete Household', 'Delete all members in this household?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: async () => {
                          try {
                            const all = await loadDataItems();
                            const updated = all.filter(p => p.householdId !== hid);
                            await AsyncStorage.setItem('profiles', JSON.stringify(updated));
                            await loadProfiles();
                          } catch (e) {
                            Alert.alert('Error', 'Failed to delete household.');
                          }
                        }}
                      ])
                    }
                  >
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              );
            });
          })()}
        </ScrollView>
      </View>
    )}

    {/* HOUSEHOLD DETAIL VIEW */}
    {listView === 'detail' && (
      <View style={{ flex: 1 }}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setListView('households')}>
          <Text style={styles.backBtnText}>← Back to Households</Text>
        </TouchableOpacity>
        <Text style={styles.sectionTitle}>Household Members</Text>
        <ScrollView>
          {profiles
            .filter(p => p.householdId === selectedHousehold)
            .map(member => (
              <View key={member.id} style={styles.memberDetailCard}>
                <View style={styles.memberDetailInfo}>
                  <Text style={styles.profileName}>{member.firstName} {member.lastName}</Text>
                  <Text style={styles.profileDetails}>Age: {member.age} • {member.relationship}</Text>
                  <Text style={styles.profileDetails}>Religion: {member.religion}</Text>
                  <Text style={styles.profileDetails}>Birthdate: {member.birthDate}</Text>
                </View>
                <View style={styles.memberActions}>
                  <TouchableOpacity style={styles.editBtn} onPress={() => handleEditMember(member)}>
                    <Text style={styles.editBtnText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() =>
                      Alert.alert('Delete Member', `Delete ${member.firstName}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => handleDeleteMember(member.id) }
                      ])
                    }
                  >
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

          <TouchableOpacity
            style={[styles.primaryBtn, { marginTop: 16 }]}
            onPress={() => setListView('add')}
          >
            <Text style={styles.primaryBtnText}>+ Add New Member</Text>
          </TouchableOpacity>
          <View style={{ height: 30 }} />
        </ScrollView>
      </View>
    )}

    {/* EDIT MEMBER VIEW */}
    {listView === 'edit' && (
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setListView('detail')}>
              <Text style={styles.backBtnText}>← Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>Edit Member</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} placeholderTextColor="#64748b" value={editForm.firstName} onChangeText={v => setEditForm(p => ({...p, firstName: v}))} />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} placeholderTextColor="#64748b" value={editForm.lastName} onChangeText={v => setEditForm(p => ({...p, lastName: v}))} />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Middle Name</Text>
              <TextInput style={styles.input} placeholderTextColor="#64748b" value={editForm.middleName} onChangeText={v => setEditForm(p => ({...p, middleName: v}))} />
            </View>
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Birthdate <Text style={styles.required}>*</Text></Text>
                <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor="#64748b" value={editForm.birthDate} onChangeText={v => setEditForm(p => ({...p, birthDate: v}))} />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Age</Text>
                <View style={[styles.input, styles.disabledInput]}>
                  <Text style={styles.disabledText}>{calculateAge(editForm.birthDate) || '—'}</Text>
                </View>
              </View>
            </View>
            <Dropdown label="Relationship" options={RELATIONSHIP_OPTIONS} value={editForm.relationship} onChange={v => setEditForm(p => ({...p, relationship: v}))} placeholder="Select Relationship" />
            <Dropdown label="Religion" options={RELIGION_OPTIONS} value={editForm.religion} onChange={v => setEditForm(p => ({...p, religion: v}))} placeholder="Select Religion" />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveEdit}>
              <Text style={styles.primaryBtnText}>Save Changes</Text>
            </TouchableOpacity>
            <View style={{ height: 30 }} />
          </ScrollView>
        )}

        {/* ADD MEMBER VIEW */}
        {listView === 'add' && (
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setListView('detail')}>
              <Text style={styles.backBtnText}>← Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>Add New Member</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} placeholder="Enter first name" placeholderTextColor="#64748b" value={addForm.firstName} onChangeText={v => setAddForm(p => ({...p, firstName: v}))} />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} placeholder="Enter last name" placeholderTextColor="#64748b" value={addForm.lastName} onChangeText={v => setAddForm(p => ({...p, lastName: v}))} />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Middle Name</Text>
              <TextInput style={styles.input} placeholder="Enter middle name" placeholderTextColor="#64748b" value={addForm.middleName} onChangeText={v => setAddForm(p => ({...p, middleName: v}))} />
            </View>
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Birthdate <Text style={styles.required}>*</Text></Text>
                <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor="#64748b" value={addForm.birthDate} onChangeText={v => setAddForm(p => ({...p, birthDate: v}))} />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Age</Text>
                <View style={[styles.input, styles.disabledInput]}>
                  <Text style={styles.disabledText}>{calculateAge(addForm.birthDate) || '—'}</Text>
                </View>
              </View>
            </View>
            <Dropdown label="Relationship" options={RELATIONSHIP_OPTIONS} value={addForm.relationship} onChange={v => setAddForm(p => ({...p, relationship: v}))} placeholder="Select Relationship" />
            <Dropdown label="Religion" options={RELIGION_OPTIONS} value={addForm.religion} onChange={v => setAddForm(p => ({...p, religion: v}))} placeholder="Select Religion" />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddMember}>
              <Text style={styles.primaryBtnText}>Add Member</Text>
            </TouchableOpacity>
            <View style={{ height: 30 }} />
          </ScrollView>
        )}

      </View>
    )}

        {activeTab === 'setting' && (
  <View style={styles.panel}>
    <Text style={styles.panelTitle}>Settings</Text>

    {/* Network Status */}
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.label}>Network Status</Text>
      <View style={[styles.inputGroup, { height: 40 }]}>
        <View style={[styles.input, { justifyContent: 'center', padding: 12 }]}>
          <Text style={{
            color: networkStatus === 'online' ? '#10b981' :
                   networkStatus === 'offline' ? '#ef4444' : '#94a3b8',
            fontWeight: '600'
          }}>
            {networkStatus === 'online' ? 'Online' :
             networkStatus === 'offline' ? 'Offline' : 'Checking...'}
          </Text>
        </View>
      </View>
    </View>

    {/* Server Status */}
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.label}>Server Status</Text>
      <View style={[styles.inputGroup, { height: 40 }]}>
        <View style={[styles.input, { justifyContent: 'center', padding: 12 }]}>
          <Text style={{
            color: serverStatus === 'available' ? '#10b981' :
                   serverStatus === 'unavailable' ? '#ef4444' :
                   serverStatus === 'checking' ? '#f59e0b' : '#94a3b8',
            fontWeight: '600'
          }}>
            {serverStatus === 'available' ? 'Server Available' :
             serverStatus === 'unavailable' ? 'Server Unavailable' :
             serverStatus === 'checking' ? 'Checking Server...' : 'Unknown'}
          </Text>
        </View>
      </View>
      {networkStatus === 'online' && (
        <TouchableOpacity
          style={[styles.primaryBtn, serverStatus === 'checking' && styles.primaryBtnDisabled]}
          onPress={checkServerStatus}
          disabled={serverStatus === 'checking'}
        >
          <Text style={styles.primaryBtnText}>
            {serverStatus === 'checking' ? 'Checking...' : 'Check Server'}
          </Text>
        </TouchableOpacity>
      )}
    </View>

    {/* Upload Section */}
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.label}>Data Upload</Text>
      <View style={{ marginBottom: 12 }}>
        <Text style={{ fontSize: 13, color: '#94a3b8' }}>
          Upload saved profiles to server when connected
        </Text>
      </View>

      {networkStatus === 'online' && serverStatus === 'available' ? (
        <TouchableOpacity
          style={[styles.primaryBtn, isUploading && styles.primaryBtnDisabled]}
          onPress={async () => {
            try {
              setIsUploading(true);
              setUploadResult(null);

              // Get current profiles
              const currentProfiles = await loadDataItems();

              if (currentProfiles.length === 0) {
                setUploadResult({ success: false, message: 'No profiles to upload' });
                return;
              }

              // Prepare profiles for upload
              const profilesToUpload = prepareProfilesForUpload(currentProfiles);

              // Upload to server
              const result = await uploadProfilesToServer(profilesToUpload);

              setUploadResult({
                success: true,
                message: `Successfully uploaded ${currentProfiles.length} profiles!`
              });

              Alert.alert('Upload Success', `Uploaded ${currentProfiles.length} profiles to server`);
            } catch (error) {
              console.error('Upload failed:', error);
              setUploadResult({
                success: false,
                message: error.message || 'Upload failed'
              });

              Alert.alert('Upload Error',
                error.message || 'Failed to upload profiles. Please try again.');
            } finally {
              setIsUploading(false);
            }
          }}
          disabled={isUploading}
        >
          <Text style={styles.primaryBtnText}>
            {isUploading ? 'Uploading...' : 'Upload All Profiles'}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={{ padding: 12, backgroundColor: '#0f172a', borderRadius: 8 }}>
          <Text style={{ color: '#94a3b8', textAlign: 'center' }}>
            {networkStatus === 'offline' ?
              'Go online to upload profiles' :
              serverStatus !== 'available' ?
                'Server not available. Check connection.' :
                'Check server status to enable upload'}
          </Text>
        </View>
      )}

      {uploadResult && (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 8,
                     backgroundColor: uploadResult.success ? '#064e3b' : '#7f1d1d' }}>
          <Text style={{
            color: uploadResult.success ? '#10b981' : '#f87171',
            fontWeight: '600',
            textAlign: 'center'
          }}>
            {uploadResult.message}
          </Text>
        </View>
      )}
    </View>

    {/* Clear Data Section (Optional) */}
    <View style={{ marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#334155' }}>
      <Text style={styles.label}>Data Management</Text>
      <View style={{ marginTop: 12 }}>
        <TouchableOpacity
          style={{
            backgroundColor: '#ef4444',
            borderRadius: 8,
            paddingVertical: 12,
            alignItems: 'center'
          }}
          onPress={() => {
            Alert.alert(
              'Clear All Data',
              'Are you sure you want to delete all saved profiles? This cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete All',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await AsyncStorage.setItem('profiles', JSON.stringify([]));
                      setProfiles([]);
                      Alert.alert('Success', 'All profiles cleared');
                    } catch (error) {
                      console.error('Clear error:', error);
                      Alert.alert('Error', 'Failed to clear profiles');
                    }
                  }
                }
              ]
            );
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
            Clear All Profiles
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
)}
      </View>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {[
          { key: 'home', icon: '🏠', label: 'Home' },
          { key: 'profiling', icon: '📋', label: 'Profile' },
          { key: 'list', icon: '📑', label: 'List' },
          { key: 'setting', icon: '⚙️', label: 'Setting' },
        ].map(tab => (
          <TouchableOpacity key={tab.key} style={styles.tabItem} onPress={() => setActiveTab(tab.key)}>
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#56668b' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16,
    backgroundColor: '#1e293b', borderBottomWidth: 1, borderBottomColor: '#334155',
  },
  headerTitle: { fontSize: 15, fontWeight: '600', color: '#f8fafc', flex: 1, marginRight: 10 },
  logoutBtn: { backgroundColor: '#ef4444', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  content: { flex: 1, padding: 20 },
  panel: {
    backgroundColor: '#1e293b', borderRadius: 16, padding: 24,
    width: '100%', elevation: 6,
  },
  panelTitle: { fontSize: 20, fontWeight: 'bold', color: '#f8fafc', marginBottom: 6 },
  panelSub: { fontSize: 13, color: '#94a3b8', marginBottom: 20 },
  primaryBtn: {
    backgroundColor: '#3b82f6', borderRadius: 10,
    paddingVertical: 14, alignItems: 'center', marginTop: 10,
  },
  primaryBtnDisabled: { backgroundColor: '#475569' },
  primaryBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  scroll: { flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#f8fafc', marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  row: { flexDirection: 'row' },
  label: { fontSize: 13, fontWeight: '600', color: '#cbd5e1', marginBottom: 6 },
  required: { color: '#f87171' },
  optional: { color: '#64748b', fontWeight: '400' },
  input: {
    backgroundColor: '#0f172a', borderColor: '#334155', borderWidth: 1,
    borderRadius: 8, padding: 12, color: '#f8fafc', fontSize: 14,
  },
  disabledInput: { justifyContent: 'center' },
  disabledText: { color: '#64748b', fontSize: 14 },
  dropdown: {
    backgroundColor: '#0f172a', borderColor: '#334155', borderWidth: 1,
    borderRadius: 8, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  dropdownSelected: { color: '#f8fafc', fontSize: 14 },
  dropdownPlaceholder: { color: '#64748b', fontSize: 14 },
  dropdownArrow: { color: '#64748b', fontSize: 12 },
  dropdownList: {
    backgroundColor: '#1e293b', borderColor: '#334155', borderWidth: 1,
    borderRadius: 8, marginTop: 4, overflow: 'hidden',
  },
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#334155' },
  dropdownItemText: { color: '#94a3b8', fontSize: 14 },
  dropdownItemActive: { color: '#3b82f6', fontWeight: '600' },
  dropdownDisabled: {
    opacity: 0.5,
  },
  familyCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  familyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 8,
  },
  memberCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  memberTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 8,
  },
  profileItem: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  profileInfo: {
    marginBottom: 8,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 4,
  },
  profileDetails: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 2,
  },
  deleteBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  zoneButton: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  zoneButtonContent: {
    alignItems: 'center',
  },
  zoneButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 4,
  },
  zoneButtonCount: {
    fontSize: 14,
    color: '#94a3b8',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backButtonText: {
    color: '#3b82f6',
    fontWeight: '600',
    fontSize: 14,
  },
  tabBar: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#334155', backgroundColor: '#1e293b',
  },
  tabItem: { alignItems: 'center', padding: 8 },
  tabIcon: { fontSize: 22 },
  tabLabel: { fontSize: 11, marginTop: 4, color: '#94a3b8' },
  tabActive: { color: '#3b82f6', fontWeight: '600' },
  householdCard: {
  backgroundColor: '#1e293b', borderRadius: 12, padding: 16,
  marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  memberDetailCard: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 16, marginBottom: 12,
  },
  memberDetailInfo: { marginBottom: 10 },
  memberActions: { flexDirection: 'row', gap: 8 },
  editBtn: {
    backgroundColor: '#3b82f6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6,
  },
  editBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  backBtn: { paddingVertical: 10, marginBottom: 8 },
  backBtnText: { color: '#3b82f6', fontWeight: '600', fontSize: 14 },
  emptyText: { textAlign: 'center', padding: 20, color: '#94a3b8' },
  addResidentBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 8,
  },
  addResidentBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
});