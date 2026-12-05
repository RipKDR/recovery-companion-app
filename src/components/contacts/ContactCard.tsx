import { Mail, MessageCircle, Pen, Phone, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { FellowshipContact } from '@/store/types'

function relationshipBadgeClass(relationship: string) {
  switch (relationship) {
    case 'sponsor':
      return 'bg-primary text-primary-foreground'
    case 'sponsee':
      return 'bg-accent text-accent-foreground'
    case 'friend':
      return 'bg-secondary text-secondary-foreground'
    case 'home-group':
      return 'bg-muted text-muted-foreground'
    default:
      return 'bg-secondary text-secondary-foreground'
  }
}

function relationshipLabel(relationship: string) {
  return relationship.charAt(0).toUpperCase() + relationship.slice(1).replace('-', ' ')
}

interface ContactCardProps {
  contact: FellowshipContact
  className?: string
  onEdit: (contact: FellowshipContact) => void
  onDelete: (id: string) => void
}

export function ContactCard({ contact, className, onEdit, onDelete }: ContactCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <CardTitle className="text-lg mb-1">{contact.name}</CardTitle>
            <Badge className={relationshipBadgeClass(contact.relationshipType)}>
              {relationshipLabel(contact.relationshipType)}
            </Badge>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(contact)}
              data-testid={`button-edit-contact-${contact.id}`}
              aria-label={`Edit ${contact.name}`}
            >
              <Pen className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(contact.id)}
              data-testid={`button-delete-contact-${contact.id}`}
              aria-label={`Delete ${contact.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {contact.phone && (
          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <a href={`tel:${contact.phone}`} className="text-primary hover:underline" data-testid={`link-phone-${contact.id}`}>
              {contact.phone}
            </a>
          </div>
        )}
        {contact.email && (
          <div className="flex items-center gap-2 text-sm">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <a
              href={`mailto:${contact.email}`}
              className="text-primary hover:underline"
              data-testid={`link-email-${contact.id}`}
            >
              {contact.email}
            </a>
          </div>
        )}
        {contact.notes && (
          <div className="flex items-start gap-2 text-sm pt-2 border-t">
            <MessageCircle className="h-4 w-4 text-muted-foreground mt-0.5" />
            <p className="text-muted-foreground">{contact.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
