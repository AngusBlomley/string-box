// "How did you hear about us?" at booking. Optional; stored as the id in orders.heard_from
// so the owner can see which promotion brings in bookings.
export const HEARD_FROM = [
    { id: 'google', label: 'Google search' },
    { id: 'google-maps', label: 'Google Maps' },
    { id: 'facebook', label: 'Facebook' },
    { id: 'instagram', label: 'Instagram' },
    { id: 'reddit', label: 'Reddit' },
    { id: 'club', label: 'My tennis club' },
    { id: 'coach', label: 'My coach' },
    { id: 'friend', label: 'A friend or family member' },
    { id: 'flyer', label: 'A flyer or poster' },
    { id: 'returning', label: 'I have used StringBox before' },
    { id: 'other', label: 'Somewhere else' },
];

export function heardFromLabel(id) {
    const found = HEARD_FROM.find((h) => h.id === id);
    return found ? found.label : '';
}
