import twilio from 'twilio'

export function getSmsClient() {
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
}

export async function sendSMS(to: string, message: string) {
  if (!to) throw new Error('No phone number provided')
  const client = getSmsClient()
  return client.messages.create({
    body: message,
    from: process.env.TWILIO_PHONE_NUMBER!,
    to,
  })
}

export function reminderMessage(clientName: string, practitionerName: string, sessionTitle: string, sessionTime: string) {
  return `Hi ${clientName}, reminder: ${sessionTitle} with ${practitionerName} is at ${sessionTime}. Reply STOP to opt out.`
}
