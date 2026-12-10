
def validate_token():
    return True


def login():
    return validate_token()


def authenticate_user():
    return login()


def open_dashboard():
    return authenticate_user()
