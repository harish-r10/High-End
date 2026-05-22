from django.db import models


class Joinee(models.Model):
    name           = models.CharField(max_length=120)
    personal_email = models.EmailField(blank=True, default='')
    phone          = models.CharField(max_length=30, blank=True, default='')
    title          = models.CharField(max_length=80, blank=True, default='')
    dept           = models.CharField(max_length=80, blank=True, default='')
    joining_date   = models.DateField(null=True, blank=True)
    created        = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return self.name


class JoineeAttr(models.Model):
    """Extra custom attributes per joinee."""
    joinee = models.ForeignKey(Joinee, on_delete=models.CASCADE, related_name='extra_attrs')
    key    = models.CharField(max_length=100)
    value  = models.CharField(max_length=500, blank=True, default='')
    order  = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return f'{self.joinee.name} — {self.key}'
