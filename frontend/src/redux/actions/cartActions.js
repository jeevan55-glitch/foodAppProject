
import api from "../../utils/api";

import {
    cartRequest,
    cartSuccess,
    cartFail,
    updateCartSuccess,
    removeCartSuccess,
} from "../slices/cartSlice";

// Fetch cart items
export const fetchCartItems = () => async (dispatch, getState) => {
    try {
        const { isAuthenticated } = getState().user;

        if (!isAuthenticated) {
            dispatch(cartSuccess({ items: [], restaurant: null }));
            return;
        }

        dispatch(cartRequest());

        const { data } = await api.get("/v1/eats/cart/get-cart");

        const cart = data.data || data.cart;

        dispatch(cartSuccess({
            items: cart?.items || [],
            restaurant: cart?.restaurant || null
        }));
    } catch (error) {
        if (error.response?.status === 404) {
            dispatch(cartSuccess({ items: [], restaurant: null }));
            return;
        }

        dispatch(cartFail(
            error.response?.data?.message || "Unable to load cart"
        ));
    }
};

// Add cart item
export const addItemToCart =
    (foodItemId, restaurantId, quantity) =>
    async (dispatch, getState) => {
        try {
            dispatch(cartRequest());

            const { user } = getState().user;

            if (!user?._id) {
                dispatch(cartFail("Please log in to add items to your cart"));
                return;
            }

            const { data } = await api.post(
                "/v1/eats/cart/add-to-cart",
                { userId: user._id, foodItemId, restaurantId, quantity }
            );

            const cart = data.cart || data.data;

            dispatch(cartSuccess({
                items: cart?.items || [],
                restaurant: cart?.restaurant || null
            }));
        } catch (error) {
            dispatch(cartFail(
                error.response?.data?.message || "Unable to add item"
            ));
        }
    };

// Update cart quantity
export const updateCartQuantity =
    (foodItemId, quantity) =>
    async (dispatch, getState) => {
        try {
            dispatch(cartRequest());

            const { user } = getState().user;

            if (!user?._id) {
                dispatch(cartFail("Please log in first"));
                return;
            }

            const { data } = await api.post(
                "/v1/eats/cart/update-cart-item",
                { userId: user._id, foodItemId, quantity }
            );

            const cart = data.cart || data.data;

            dispatch(cartSuccess({
                items: cart?.items || [],
                restaurant: cart?.restaurant || null
            }));
        } catch (error) {
            dispatch(cartFail(
                error.response?.data?.message || "Unable to update cart"
            ));
        }
    };

// Remove cart item
export const removeItemFromCart =
    (foodItemId) =>
    async (dispatch, getState) => {
        try {
            dispatch(cartRequest());

            const { user } = getState().user;

            if (!user?._id) {
                dispatch(cartFail("Please log in first"));
                return;
            }

            const { data } = await api.delete(
                "/v1/eats/cart/delete-cart-item",
                {
                    data: { userId: user._id, foodItemId }
                }
            );

            const cart = data.cart || data.data;

            dispatch(cartSuccess({
                items: cart?.items || [],
                restaurant: cart?.restaurant || null
            }));
        } catch (error) {
            dispatch(cartFail(
                error.response?.data?.message || "Unable to remove item"
            ));
        }
    };
