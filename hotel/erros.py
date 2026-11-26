class ErroAPI(Exception):

    def __init__(self, mensagem: str, status: int = 400, **extra):
        super().__init__(mensagem)
        self.mensagem, self.status, self.extra = mensagem, status, extra
