import AppError from "../utils/AppError.js";

export function createUserController({ UserModel }) {
  return {
    async getProfile(request, response) {
      const user = await UserModel.findById(request.userId).select("name email createdAt");
      if (!user) {
        throw new AppError(404, "User account was not found.");
      }

      response.json({
        user: {
          id: String(user._id ?? user.id),
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
        },
      });
    },
  };
}
