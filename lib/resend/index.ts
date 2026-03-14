import { Resend } from 'resend'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY!)
}

export async function sendReminderEmail({
  to, clientName, practitionerName, sessionTitle, sessionTime,
}: {
  to: string
  clientName: string
  practitionerName: string
  sessionTitle: string
  sessionTime: string
}) {
  return getResend().emails.send({
    from: 'PracticeSync <reminders@practicesync.app>',
    to,
    subject: `Reminder: ${sessionTitle} with ${practitionerName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d9488;">Appointment Reminder</h2>
        <p>Hi ${clientName},</p>
        <p>This is a reminder for your upcoming session:</p>
        <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <strong>${sessionTitle}</strong><br/>
          with ${practitionerName}<br/>
          ${sessionTime}
        </div>
        <p style="color: #6b7280; font-size: 12px;">Sent by PracticeSync</p>
      </div>
    `,
  })
}
