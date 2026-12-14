import { ArrowRight, ArrowUpRight, Check, House, MapPin, MessageCircle, Sparkles, Users, BriefcaseBusiness, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { categories, frequentlyAskedQuestions, popularServices } from "@/data/homepage";
import ScrollReveal from "@/components/ui/scroll-reveal";
import FAQItem from "@/components/home/faq-item";

function SectionHeading({ eyebrow, title, description, align = "left" }) {
    return (
        <div className={`section-heading section-heading--${align}`}>
            {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
            {description && <p>{description}</p>}
        </div>
    );
}

export function CategorySection({ selectedCategory, onSelect, catalogCategories = [] }) {
    const displayedCategories = catalogCategories.length
        ? catalogCategories.map((category) => ({
              id: category.id,
              label: category.name,
              Icon: BriefcaseBusiness,
          }))
        : categories.map((category) => ({
              id: category.id,
              label: category.label,
              Icon: category.icon,
          }));

    return (
        <section className="category-section" id="categorias" aria-labelledby="category-title">
            <div className="category-inner mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="category-heading">
                    <span className="section-eyebrow">Encontre por categoria</span>
                    <h2 className="sr-only" id="category-title">
                        Explore os tipos de serviço
                    </h2>
                </div>
                <div className="category-scroller" aria-label="Filtrar serviços por categoria">
                    <button type="button" className={`category-chip ${selectedCategory === "todas" ? "is-active" : ""}`} aria-pressed={selectedCategory === "todas"} onClick={() => onSelect("todas")}>
                        Todas
                    </button>
                    {displayedCategories.map(({ id, label, Icon }) => (
                        <button type="button" className={`category-chip ${selectedCategory === label ? "is-active" : ""}`} key={id} aria-pressed={selectedCategory === label} onClick={() => onSelect(label)}>
                            <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                            {label}
                        </button>
                    ))}
                </div>
                <a className="category-more" href="#profissionais">
                    Ver serviços <ArrowRight size={15} aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}

function ProfessionalCard({ professional }) {
    const whatsapp = String(professional.whatsapp || "").replace(/\D/g, "");
    const contactUrl = whatsapp ? "https://wa.me/" + whatsapp : null;

    return (
        <Card className="professional-card">
            <div className="professional-photo">
                <img src={professional.image} alt={professional.imageAlt} loading="lazy" />
                <Badge variant="demo">{professional.isPersisted ? "Cadastro ativo" : "Exemplo visual"}</Badge>
            </div>
            <CardContent className="professional-card-content">
                <span className="professional-category">{professional.category}</span>
                <h3>{professional.title}</h3>
                <p>{professional.description}</p>
                <div className="professional-card-meta">
                    <MapPin size={14} aria-hidden="true" />
                    <span>{professional.city || "Região não informada"}</span>
                </div>
                {professional.professionalName && (
                    <div className="professional-card-meta">
                        <BriefcaseBusiness size={14} aria-hidden="true" />
                        <span>{professional.professionalName}</span>
                    </div>
                )}
                {contactUrl ? (
                    <a className="professional-card-link" href={contactUrl} target="_blank" rel="noreferrer">
                        Entrar em contato <ArrowRight size={15} aria-hidden="true" />
                    </a>
                ) : (
                    <a className="professional-card-link" href="/servicos">
                        Ver serviços <ArrowRight size={15} aria-hidden="true" />
                    </a>
                )}
            </CardContent>
        </Card>
    );
}

export function ProfessionalSection({ professionals, hasSearched, query, city, selectedCategory, onClearFilters, hasRealServices = false }) {
    const hasFilters = hasSearched || selectedCategory !== "todas" || Boolean(city.trim());
    return (
        <section className="professionals-section section-space" id="profissionais" aria-labelledby="professionals-title">
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="professionals-topline">
                    <SectionHeading eyebrow={hasRealServices ? "Serviços cadastrados" : "Possibilidades para sua região"} title={hasRealServices ? "Serviços de profissionais da região" : "Conheça como os perfis serão apresentados"} description={hasRealServices ? "Encontre serviços cadastrados por profissionais e entre em contato diretamente." : "Estes exemplos ilustram a apresentação da plataforma. Cadastre um profissional para publicar serviços reais."} />
                    <span className="demo-disclaimer">
                        <span aria-hidden="true" />
                        {hasRealServices ? "Dados da planilha" : "Conteúdo de exemplo"}
                    </span>
                </div>
                {hasFilters && (
                    <div className="results-feedback" aria-live="polite">
                        <div>
                            <strong>
                                {professionals.length} serviço{professionals.length === 1 ? "" : "s"} encontrado{professionals.length === 1 ? "" : "s"}
                            </strong>
                            <span>
                                {query.trim() ? ` Busca por “${query.trim()}”.` : selectedCategory !== "todas" ? ` Categoria: ${selectedCategory}.` : ""}
                                {city.trim() ? ` Localidade: ${city.trim()}.` : ""}
                            </span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={onClearFilters}>
                            Limpar filtros
                        </Button>
                    </div>
                )}
                {professionals.length ? (
                    <div className="professional-grid">
                        {professionals.map((person) => (
                            <ProfessionalCard key={person.id} professional={person} />
                        ))}
                    </div>
                ) : (
                    <div className="empty-results">
                        <h3>Nenhum serviço encontrado</h3>
                        <p>Tente outra palavra, cidade ou categoria.</p>
                        <Button variant="outline" onClick={onClearFilters}>
                            Limpar busca
                        </Button>
                    </div>
                )}
                {!hasRealServices && <p className="photo-credit-note">As imagens e os perfis mostrados são ilustrativos; ainda não há serviços publicados na planilha.</p>}
            </div>
        </section>
    );
}

export function PopularServices() {
    return (
        <section className="popular-section section-space" id="servicos-populares">
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="popular-layout">
                    <div className="popular-intro">
                        <span className="section-eyebrow">Serviços do dia a dia</span>
                        <h2>Pequenos cuidados que fazem diferença.</h2>
                        <p>Uma vitrine organizada para facilitar a descoberta de soluções para sua casa e sua rotina.</p>
                    </div>
                    <ul className="popular-list">
                        {popularServices.map((service) => (
                            <li key={service}>
                                <span className="popular-check">
                                    <Check size={14} aria-hidden="true" />
                                </span>
                                {service}
                            </li>
                        ))}
                    </ul>
                    <div className="popular-image">
                        <img src="https://images.pexels.com/photos/32588548/pexels-photo-32588548.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Profissional realizando um reparo hidráulico." loading="lazy" />
                        <span>Exemplo visual de serviço</span>
                    </div>
                    <div className="popular-aside">
                        <span className="popular-aside-number">01 / 03</span>
                        <h3>Encontre o serviço certo para sua necessidade.</h3>
                        <p>Pesquise por categoria e conheça a proposta do AgiPerto.</p>
                        <a href="#categorias" className="text-link">
                            Explorar categorias <ArrowRight size={16} aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function AboutSection() {
    return (
        <section className="about-section section-space" id="sobre">
            <div className="mx-auto grid w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="about-copy">
                    <SectionHeading eyebrow="Sobre o AgiPerto" title="Uma ponte entre quem precisa e quem sabe fazer." description="O AgiPerto nasce com uma ideia simples: organizar a descoberta de serviços e dar mais visibilidade a profissionais autônomos e pequenos empreendedores da região." />
                    <div className="about-points">
                        <div>
                            <span className="about-point-icon">
                                <MapPin size={19} />
                            </span>
                            <span>
                                <strong>Olhar local</strong>
                                <small>Serviços organizados por região e área de atendimento.</small>
                            </span>
                        </div>
                        <div>
                            <span className="about-point-icon">
                                <Users size={19} />
                            </span>
                            <span>
                                <strong>Mais visibilidade</strong>
                                <small>Um espaço para apresentar serviços de forma clara.</small>
                            </span>
                        </div>
                        <div>
                            <span className="about-point-icon">
                                <House size={19} />
                            </span>
                            <span>
                                <strong>Contato direto</strong>
                                <small>A proposta é aproximar pessoas e profissionais.</small>
                            </span>
                        </div>
                    </div>
                    <a className="text-link" href="/servicos">
                        Explorar serviços <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                </div>
                <div className="about-gallery" aria-label="Imagens ilustrativas de serviços">
                    <figure className="about-gallery-main">
                        <img src="https://images.pexels.com/photos/27176671/pexels-photo-27176671.jpeg?auto=compress&cs=tinysrgb&w=1000" alt="Pessoa cuidando da limpeza de uma sala." loading="lazy" />
                        <figcaption>Cuidados com o lar</figcaption>
                    </figure>
                    <figure className="about-gallery-top">
                        <img src="https://images.pexels.com/photos/6474471/pexels-photo-6474471.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Profissional pintando uma parede." loading="lazy" />
                        <figcaption>Manutenção</figcaption>
                    </figure>
                    <figure className="about-gallery-bottom">
                        <img src="https://images.pexels.com/photos/27176054/pexels-photo-27176054.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Mãos com luvas cuidando de plantas no jardim." loading="lazy" />
                        <figcaption>Jardinagem</figcaption>
                    </figure>
                    <div className="about-gallery-note">
                        <strong>Conexões que começam perto.</strong>
                        <span>Imagem e composição demonstrativas.</span>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function ProfessionalsCTA() {
    return (
        <section className="professionals-cta-section section-space" id="profissionais-cta">
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="professionals-cta-card">
                    <div className="professionals-cta-copy">
                        <span className="cta-eyebrow">
                            <BriefcaseBusiness size={16} />
                            Para quem oferece serviços
                        </span>
                        <h2>Seu trabalho merece ser encontrado.</h2>
                        <p>O AgiPerto oferece uma vitrine demonstrativa para organizar serviços por categoria e região e aproximar moradores e profissionais.</p>
                        <a className="cta-button" href="/?auth=demo&mode=register">
                            Abrir cadastro demonstrativo <ArrowRight size={17} />
                        </a>
                        <span className="cta-note">
                            <CheckCircle2 size={15} />
                            Interface de cadastro em demonstração; sem envio de dados
                        </span>
                    </div>
                    <div className="professionals-cta-image">
                        <img src="https://images.pexels.com/photos/27928762/pexels-photo-27928762.jpeg?auto=compress&cs=tinysrgb&w=1000" alt="Imagem ilustrativa de profissional executando um serviço." loading="lazy" />
                        <span>Profissionais e pequenos negócios</span>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function FAQSection() {
    return (
        <section className="faq-section section-space " id="perguntas" aria-labelledby="faq-title">
            <div className=" grid w-full px-4 sm:px-6 lg:px-29">
                <ScrollReveal start="top 93%" y="23" duration="1" as="div" className="faq-intro">
                    <div className="faq-illustration" aria-hidden="true">
                        <span className="faq-illustration-bubble">
                            <MessageCircle size={43} strokeWidth={1.7} />
                            <span className="faq-illustration-mark">?</span>
                        </span>
                        <Sparkles className="faq-illustration-spark" size={19} strokeWidth={1.8} />
                        <span className="faq-illustration-accent" />
                    </div>

                    <h2 className="faq-title" id="faq-title">
                        <span>Perguntas</span>
                        <span>frequentes</span>
                    </h2>

                    <p className="faq-description">Veja como consultar serviços, conhecer os exemplos e entender os limites desta demonstração.</p>

                    <div className="faq-support">
                        <span>Não encontrou sua dúvida?</span>
                        <a href="https://github.com/kleber-goncalves/home-service" target="_blank" rel="noreferrer">
                            Acessar o projeto <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                    </div>
                </ScrollReveal>

                <div className="faq-list">
                    {frequentlyAskedQuestions.map((item) => (
                        <FAQItem item={item} key={item.question} />
                    ))}
                </div>
            </div>
        </section>
    );
}

export function SiteFooter() {
    const links = [
        ["Início", "#inicio"],
        ["Categorias", "#categorias"],
        ["Sobre", "#sobre"],
        ["Perguntas frequentes", "#perguntas"],
    ];
    return (
        <footer className="site-footer">
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="footer-main">
                    <div className="footer-brand-block">
                        <a className="brand brand--footer" href="#inicio">
                            <img className="brand-mark" src="/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png" alt="" srcset="" />
                            <div className="brande-contect-txt">
                                <span className="brand-name">AgiPerto</span>
                                <span className="brand-txt">Agilidade que aproxima.</span>
                            </div>
                        </a>
                        <p>Conectando pessoas e serviços na sua região.</p>
                    </div>
                    <nav className="footer-nav" aria-label="Navegação do rodapé">
                        {links.map(([label, href]) => (
                            <a href={href} key={href}>
                                {label}
                            </a>
                        ))}
                    </nav>
                    <a className="footer-repository-link" href="https://github.com/kleber-goncalves/home-service" target="_blank" rel="noreferrer">
                        Conheça o projeto <ArrowUpRight size={15} />
                    </a>
                </div>
                <div className="footer-bottom">
                    <span>© {new Date().getFullYear()} AgiPerto.</span>
                    <span>Projeto acadêmico — versão demonstrativa.</span>
                </div>
            </div>
        </footer>
    );
}
