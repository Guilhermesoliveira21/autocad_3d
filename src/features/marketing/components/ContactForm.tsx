import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const contactSchema = z.object({
  name: z.string().min(2, 'Informe seu nome'),
  email: z.email('Informe um e-mail válido'),
  type: z.enum(['support', 'suggestion', 'partnership', 'commercial', 'education']),
  subject: z.string().min(3, 'Informe o assunto'),
  message: z.string().min(20, 'Escreva pelo menos 20 caracteres'),
})
type ContactValues = z.infer<typeof contactSchema>

export function ContactForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: { type: 'support' } })
  const onSubmit = () => { /* A integração será habilitada com o back-end. */ }
  return <form className="contact-form" onSubmit={handleSubmit(onSubmit)}><div className="form-grid"><label>Nome<input {...register('name')} placeholder="Seu nome" />{errors.name && <small>{errors.name.message}</small>}</label><label>E-mail<input {...register('email')} type="email" placeholder="voce@exemplo.com" />{errors.email && <small>{errors.email.message}</small>}</label></div><label>Tipo de contato<select {...register('type')}><option value="support">Suporte</option><option value="suggestion">Sugestão</option><option value="partnership">Parceria</option><option value="commercial">Comercial</option><option value="education">Educacional</option></select></label><label>Assunto<input {...register('subject')} placeholder="Como podemos ajudar?" />{errors.subject && <small>{errors.subject.message}</small>}</label><label>Mensagem<textarea {...register('message')} rows={6} placeholder="Conte um pouco mais sobre sua necessidade" />{errors.message && <small>{errors.message.message}</small>}</label><button className="marketing-button primary" type="submit" disabled>Envio indisponível na demonstração</button><p className="form-notice">O formulário está preparado, mas nenhum dado será enviado enquanto o back-end não estiver disponível.</p></form>
}
