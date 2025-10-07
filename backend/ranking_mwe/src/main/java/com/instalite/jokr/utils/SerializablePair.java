package com.instalite.jokr.utils;

import java.io.Serializable;

/**
 * Represents a generic pair of values.
 *
 * @param <A> the type of the left value
 * @param <B> the type of the right value
 */
public class SerializablePair<A, B> implements Serializable, Comparable<SerializablePair<A, B>> {
    /**
     * The default serial version UID.
     */
    private static final long serialVersionUID = 1L;

    private A left;
    private B right;

    /**
     * Constructs a new MyPair object with the specified left and right values.
     *
     * @param l the left value
     * @param r the right value
     */
    public SerializablePair(A l, B r) {
        left = l;
        right = r;
    }

    /**
     * Returns the left value of this pair.
     *
     * @return the left value
     */
    public A getLeft() {
        return left;
    }

    /**
     * Sets the left value of this pair.
     *
     * @param left the new left value
     */
    public void setLeft(A left) {
        this.left = left;
    }

    /**
     * Returns the right value of this pair.
     *
     * @return the right value
     */
    public B getRight() {
        return right;
    }

    /**
     * Sets the right value of this pair.
     *
     * @param right the new right value
     */
    public void setRight(B right) {
        this.right = right;
    }

    @Override
    public boolean equals(Object o) {
        if (o == this) {
            return true;
        }
        if (!(o instanceof SerializablePair)) {
            return false;
        }
        // Suppressing unchecked warnings because we know that the left and right values are of type A and B
        @SuppressWarnings("unchecked")
        SerializablePair<?, ?> p = (SerializablePair<?, ?>) o;
        return left.equals(p.getLeft()) && right.equals(p.getRight());
    }

    @Override
    public int compareTo(SerializablePair<A, B> o) {
        int cmp = ((Comparable<A>) left).compareTo(o.getLeft());
        if (cmp == 0) {
            cmp = ((Comparable<B>) right).compareTo(o.getRight());
        }
        return cmp;
    }

    @Override
    public int hashCode() {
        return left.hashCode() ^ right.hashCode();
    }

    /**
     * Returns a string representation of this pair.
     *
     * @return a string representation of this pair
     */
    @Override
    public String toString() {
        return "(" + left.toString() + ", " + right.toString() + ")";
    }
}