/** Opens the reflection sheet in Journal for this meeting. Only the id travels; Journal looks the meeting up itself. */
export const reflectOn = (meetingId: string) => `/journal?reflect=new&meeting=${encodeURIComponent(meetingId)}`
