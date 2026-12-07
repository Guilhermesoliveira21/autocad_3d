import { Construction } from 'lucide-react'
export default function PlaceholderPage({ title }: { title: string }) { return <section className="dashboard-content"><div className="empty-state"><Construction /><h1>{title}</h1><p>Esta área está preparada na arquitetura e será conectada aos dados reais em uma próxima etapa.</p></div></section> }
