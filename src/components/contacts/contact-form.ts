export interface ContactFormState {
  name: string
  phone: string
  email: string
  relationshipType: string
  isEmergencyContact: boolean
  notes: string
}

export const emptyContactForm = (): ContactFormState => ({
  name: '',
  phone: '',
  email: '',
  relationshipType: 'friend',
  isEmergencyContact: false,
  notes: '',
})
