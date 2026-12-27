import { useEffect, useRef, useState } from 'react';
import { fetchProfiles, saveProfile } from '../services/profiles.js';
import { describeSchemaError } from '../../../lib/schemaError.js';

export function useAccountProfile({ userId, cloudReady, cloudTripId, cloudVersion, isCurrentSession }) {
  const [profiles, setProfiles] = useState({});
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [revision, setRevision] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    if (!userId || !cloudReady) {
      setProfiles({});
      setError('');
      return undefined;
    }
    let active = true;
    const request = ++requestRef.current;
    fetchProfiles().then((next) => {
      if (active && request === requestRef.current) {
        setProfiles(next);
        setError('');
      }
    }).catch((loadError) => {
      if (active && request === requestRef.current) {
        setError(`Não foi possível carregar os ícones de perfil: ${describeSchemaError(loadError)}`);
      }
    });
    return () => { active = false; };
  }, [userId, cloudReady, cloudTripId, cloudVersion, retry]);

  const retryProfiles = () => setRetry((value) => value + 1);

  const saveProfileIcon = async ({ icon, photo, useExistingPhoto, displayName }) => {
    const profile = await saveProfile(userId, {
      icon,
      photo,
      displayName,
      existingPhotoPath: useExistingPhoto ? profiles[userId]?.photoPath : null,
    }, isCurrentSession);
    if (!isCurrentSession() || !profile) return;
    requestRef.current += 1;
    setProfiles((current) => ({ ...current, [userId]: profile }));
    setRevision((value) => value + 1);
    setError('');
  };

  return {
    profiles,
    profileError: error,
    retryProfiles,
    historyProfileRevision: revision,
    saveProfileIcon,
  };
}
