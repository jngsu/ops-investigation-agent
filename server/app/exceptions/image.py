from .base import AppError


class ImageInvalidError(AppError):
    status_code = 400
    message = "The attached file is not an image this app can read (JPEG, PNG, WebP or GIF)."


class ImageTooLargeError(AppError):
    status_code = 413
    message = "The attached image is too large."


class ImageNotFoundError(AppError):
    status_code = 404
    message = "Image not found."
